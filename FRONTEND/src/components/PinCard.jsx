import { useState } from 'react';
import { IoEllipsisHorizontal, IoShareOutline } from 'react-icons/io5';

function PinCard({ pin, onClick, onSave, onShare, onMore }) {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div>
      <div className="pin-card" onClick={() => onClick(pin.id)}>
          <img
            className="pin-image"
            src={pin.imageUrl}
            alt={pin.title}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
            style={{
              opacity: imgLoaded ? 1 : 0,
              transition: 'opacity 0.3s',
              backgroundColor: '#e0e0e0',
              minHeight: imgLoaded ? 'auto' : (pin.height || 200),
            }}
          />
          <div className="pin-overlay">
            <button
              className={`pin-save-btn ${pin.saved ? 'saved' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onSave?.(pin.id);
              }}
            >
              {pin.saved ? 'Saved' : 'Save'}
            </button>
            <div className="pin-bottom">
              <button
                className="pin-action-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onShare?.(pin);
                }}
              >
                <IoShareOutline />
              </button>
              <button
                className="pin-action-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onMore?.();
                }}
              >
                <IoEllipsisHorizontal />
              </button>
            </div>
          </div>
        </div>
      <div className="pin-info">
        {pin.title && <div className="pin-title">{pin.title}</div>}
        <div className="pin-author-row">
          <img className="pin-author-avatar" src={pin.author.avatar} alt={pin.author.name} />
          <span className="pin-author-name">{pin.author.name}</span>
        </div>
      </div>
    </div>
  );
}

export default PinCard;
