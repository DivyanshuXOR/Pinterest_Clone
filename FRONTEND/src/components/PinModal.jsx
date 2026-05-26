import { useEffect, useState } from 'react';
import { IoClose, IoEllipsisHorizontal, IoShareOutline, IoLinkOutline, IoHeartOutline } from 'react-icons/io5';

function PinModal({ pin, onClose, onSave, onLike, onFollow, onShare, onCopyLink, onAddComment, onMore }) {
  if (!pin) return null;
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    setCommentText('');
  }, [pin.id]);

  const handleCommentSubmit = () => {
    if (!commentText.trim()) return;
    onAddComment?.(pin.id, commentText);
    setCommentText('');
  };

  return (
    <div className="pin-modal-backdrop" onClick={onClose}>
      <button className="pin-modal-close" onClick={onClose}>
        <IoClose />
      </button>
      <div className="pin-modal" onClick={e => e.stopPropagation()}>
        <div className="pin-modal-image">
          <img src={pin.imageUrl} alt={pin.title} />
        </div>
        <div className="pin-modal-content">
          <div className="pin-modal-actions">
            <div className="pin-modal-icon-group">
              <button className="pin-modal-icon-btn" onClick={onMore}><IoEllipsisHorizontal /></button>
              <button className="pin-modal-icon-btn" onClick={() => onShare?.(pin)}><IoShareOutline /></button>
              <button className="pin-modal-icon-btn" onClick={() => onCopyLink?.(pin)}><IoLinkOutline /></button>
            </div>
            <button
              className={`pin-modal-save-btn ${pin.saved ? 'saved' : ''}`}
              onClick={() => onSave?.(pin.id)}
            >
              {pin.saved ? 'Saved' : 'Save'}
            </button>
          </div>

          <h1 className="pin-modal-title">{pin.title}</h1>
          <p className="pin-modal-desc">{pin.description}</p>

          <div className="pin-modal-stats">
            <button
              className={`pin-like-btn ${pin.liked ? 'active' : ''}`}
              onClick={() => onLike?.(pin.id)}
            >
              <IoHeartOutline />
              <span>{pin.likesCount}</span>
            </button>
            <div className="pin-modal-saves">{pin.savesCount} saves</div>
          </div>

          <div className="pin-modal-author">
            <img className="pin-modal-author-avatar" src={pin.author.avatar} alt={pin.author.name} />
            <div className="pin-modal-author-info">
              <div className="pin-modal-author-name">{pin.author.name}</div>
              <div className="pin-modal-author-followers">{pin.author.followers} followers</div>
            </div>
            <button className="pin-modal-follow-btn" onClick={() => onFollow?.(pin.id)}>
              {pin.author.following ? 'Following' : 'Follow'}
            </button>
          </div>

          <div className="pin-modal-comments-header">
            Comments ({pin.commentsCount})
          </div>
          {pin.commentsList.map((c) => (
            <div key={c.id} className="pin-modal-comment">
              <div className="pin-modal-comment-avatar" style={{background: c.color}}>
                {c.name[0]}
              </div>
              <div className="pin-modal-comment-text">
                <span className="pin-modal-comment-name">{c.name}</span> {c.text}
              </div>
            </div>
          ))}

          <div style={{ marginTop: 'auto', paddingTop: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
            <div className="header-avatar" style={{ width: 32, height: 32, fontSize: 14 }}>D</div>
            <input
              placeholder="Add a comment"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCommentSubmit();
              }}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: 24,
                background: '#efefef', fontSize: 14
              }}
            />
            <button className="pin-modal-post-btn" onClick={handleCommentSubmit}>
              Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PinModal;
