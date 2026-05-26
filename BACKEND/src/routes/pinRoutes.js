const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Pin = require('../models/Pin');
const Comment = require('../models/Comment');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { protect } = require('../middleware/auth');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-z0-9.]/gi, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image uploads are allowed'));
    }
  },
});

function getLocalImagePath(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return null;
  return path.join(uploadsDir, imageUrl.replace('/uploads/', ''));
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, category } = req.query;
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const total = await Pin.countDocuments(filter);
    const items = await Pin.find(filter)
      .populate('author', 'name avatarUrl followers')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const enriched = await Promise.all(
      items.map(async (pin) => {
        const commentsCount = await Comment.countDocuments({ pin: pin._id });
        return {
          ...pin.toObject(),
          likesCount: pin.likes.length,
          savesCount: pin.saves.length,
          commentsCount,
          author: {
            ...pin.author.toObject(),
            followersCount: pin.author.followers.length,
          },
        };
      })
    );

    res.json({
      items: enriched,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  })
);

router.post(
  '/',
  protect,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const { title, description, category, imageUrl } = req.body;
    const uploadedImage = req.file ? `/uploads/${req.file.filename}` : '';
    const finalImageUrl = uploadedImage || imageUrl;

    if (!title || !finalImageUrl) {
      res.status(400);
      throw new Error('Title and image are required');
    }

    const pin = await Pin.create({
      title,
      description: description || '',
      category: category || 'All',
      imageUrl: finalImageUrl,
      author: req.user._id,
    });

    const populated = await pin.populate('author', 'name avatarUrl');

    res.status(201).json({ pin: populated });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id).populate('author', 'name avatarUrl followers');
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    const commentsCount = await Comment.countDocuments({ pin: pin._id });

    res.json({
      pin: {
        ...pin.toObject(),
        author: {
          ...pin.author.toObject(),
          followersCount: pin.author.followers.length,
        },
      },
      likesCount: pin.likes.length,
      savesCount: pin.saves.length,
      commentsCount,
    });
  })
);

router.patch(
  '/:id',
  protect,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    if (pin.author.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized');
    }

    if (req.body.title) pin.title = req.body.title;
    if (req.body.description !== undefined) pin.description = req.body.description;
    if (req.body.category) pin.category = req.body.category;

    if (req.file) {
      const oldPath = getLocalImagePath(pin.imageUrl);
      if (oldPath && fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
      pin.imageUrl = `/uploads/${req.file.filename}`;
    }

    await pin.save();

    const populated = await pin.populate('author', 'name avatarUrl');
    res.json({ pin: populated });
  })
);

router.delete(
  '/:id',
  protect,
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    if (pin.author.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized');
    }

    const oldPath = getLocalImagePath(pin.imageUrl);
    if (oldPath && fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }

    await Comment.deleteMany({ pin: pin._id });
    await User.updateMany({ savedPins: pin._id }, { $pull: { savedPins: pin._id } });
    await pin.deleteOne();

    res.json({ message: 'Pin removed' });
  })
);

router.post(
  '/:id/like',
  protect,
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    const userId = req.user._id.toString();
    const existingIndex = pin.likes.findIndex((id) => id.toString() === userId);
    let liked = false;

    if (existingIndex >= 0) {
      pin.likes.splice(existingIndex, 1);
    } else {
      pin.likes.push(req.user._id);
      liked = true;
    }

    await pin.save();
    res.json({ liked, likesCount: pin.likes.length });
  })
);

router.post(
  '/:id/save',
  protect,
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    const userId = req.user._id.toString();
    const pinIndex = pin.saves.findIndex((id) => id.toString() === userId);
    let saved = false;

    if (pinIndex >= 0) {
      pin.saves.splice(pinIndex, 1);
      await User.updateOne({ _id: req.user._id }, { $pull: { savedPins: pin._id } });
    } else {
      pin.saves.push(req.user._id);
      await User.updateOne({ _id: req.user._id }, { $addToSet: { savedPins: pin._id } });
      saved = true;
    }

    await pin.save();
    res.json({ saved, savesCount: pin.saves.length });
  })
);

router.get(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);

    const total = await Comment.countDocuments({ pin: pin._id });
    const items = await Comment.find({ pin: pin._id })
      .populate('author', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      items,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    });
  })
);

router.post(
  '/:id/comments',
  protect,
  asyncHandler(async (req, res) => {
    const { text } = req.body;

    if (!text) {
      res.status(400);
      throw new Error('Comment text is required');
    }

    const pin = await Pin.findById(req.params.id);
    if (!pin) {
      res.status(404);
      throw new Error('Pin not found');
    }

    const comment = await Comment.create({
      pin: pin._id,
      author: req.user._id,
      text,
    });

    const populated = await comment.populate('author', 'name avatarUrl');
    res.status(201).json({ comment: populated });
  })
);

module.exports = router;
