const express = require('express');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('savedPins', 'title imageUrl')
      .populate('followers', 'name avatarUrl')
      .populate('following', 'name avatarUrl');

    res.json({
      user,
      followersCount: user.followers.length,
      followingCount: user.following.length,
    });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('followers', 'name avatarUrl')
      .populate('following', 'name avatarUrl');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    res.json({
      user,
      followersCount: user.followers.length,
      followingCount: user.following.length,
    });
  })
);

router.post(
  '/:id/follow',
  protect,
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot follow yourself');
    }

    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      res.status(404);
      throw new Error('User not found');
    }

    const userId = req.user._id.toString();
    const isFollowing = targetUser.followers.some((id) => id.toString() === userId);

    if (isFollowing) {
      await User.updateOne({ _id: targetUser._id }, { $pull: { followers: req.user._id } });
      await User.updateOne({ _id: req.user._id }, { $pull: { following: targetUser._id } });
    } else {
      await User.updateOne({ _id: targetUser._id }, { $addToSet: { followers: req.user._id } });
      await User.updateOne({ _id: req.user._id }, { $addToSet: { following: targetUser._id } });
    }

    const refreshed = await User.findById(req.params.id).select('followers following');

    res.json({
      following: !isFollowing,
      followersCount: refreshed.followers.length,
      followingCount: refreshed.following.length,
    });
  })
);

module.exports = router;
