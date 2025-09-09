import { useEffect, useMemo, useState } from "react";
import { Modal, Badge, Button, Spinner } from "react-bootstrap";
import { FaDollarSign, FaFlag, FaUtensils } from "react-icons/fa";

const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200">
      <rect width="100%" height="100%" fill="#0b0b0b"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            fill="#cfcfcf" font-size="42" font-family="system-ui">Image</text>
    </svg>`
  );

/** Single card view — header + scrollable body */
function CardView({ item, tags, className = "", onDone }) {
  return (
    <div className={`tndr-card ${className}`}>
      {/* Header (inside card, sticky) */}
      <div className="tndr-card-header d-flex align-items-center justify-content-between px-3 py-2">
        <div className="h4 mb-0 text-truncate">{item?.primary_name ?? "—"}</div>
        <Button variant="outline-light" size="sm" onClick={onDone}>Done</Button>
      </div>

      {/* Scrollable content (image + sections) */}
      <div className="tndr-scroll">
        {/* Image */}
        <div className="tndr-hero">
          <img
            src={item?.image_url || PLACEHOLDER}
            alt={item?.primary_name || "Menu item image"}
            className="w-100 h-100"
            style={{ objectFit: "cover", display: "block" }}
            onError={(e) => { e.currentTarget.src = PLACEHOLDER; }}
          />
        </div>

        {/* Sections */}
        <div className="tndr-body">
          <section className="tbox">
            <div className="small text-secondary mb-1">Match</div>
            <div className="fw-semibold">Personal Match — coming soon</div>
          </section>

          {item?.description && (
            <section className="tbox">
              <div className="small text-secondary mb-1">Description</div>
              <div>{item.description}</div>
            </section>
          )}

          <section className="tbox">
            <div className="small text-secondary mb-2">Essentials</div>

            <div className="mb-2 d-flex align-items-center">
              <FaDollarSign className="me-2" />
              <span className="fw-semibold">
                {item?.price != null ? `${Number(item.price).toFixed(0)}` : "—"}
              </span>
            </div>

            <div className="mb-2 d-flex align-items-center">
              <FaFlag className="me-2" />
              <span>{item?.cuisine_category ?? "—"}</span>
            </div>

            <div className="mb-2 d-flex align-items-center">
              <FaUtensils className="me-2" />
              <span>{(tags.find(t => /main|appetizer|dessert/i.test(t))) || "—"}</span>
            </div>

            <div className="mt-2">
              <span className="text-secondary">Tags:</span>
              <div className="mt-2 d-flex flex-wrap gap-2">
                {(item?.cuisine_tags || []).slice(0, 8).map(t => (
                  <Badge key={t} bg="secondary" className="rounded-pill">{t}</Badge>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function MenuTinder({ show, onHide }) {
  const [loading, setLoading] = useState(true);
  const [menu, setMenu] = useState(null);
  const [rewinding, setRewinding] = useState(false);
  const [rewindItem, setRewindItem] = useState(null);
  const [canRewind, setCanRewind] = useState(false);
  const [cancelledCard, setCancelledCard] = useState(null);

  // index of the "top" card
  const [idx, setIdx] = useState(0);
  // swipe-out direction: 'left' | 'right' | 'up' | null
  const [leavingDir, setLeavingDir] = useState(null);

  const ANIM_MS = 320;

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/menu.json");
        const json = await res.json();
        if (!mounted) return;
        setMenu(json?.data || null);
      } catch (e) {
        console.error(e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const items = menu?.menu_items ?? [];
  const item = items.length ? items[idx % items.length] : null;
  const nextItem = items.length ? items[(idx + 1) % items.length] : null;

  const tags = useMemo(() => (item?.cuisine_tags || []).slice(0, 6), [item]);

  // Swipe trigger — animate front out; after it ends, advance index
  function triggerSwipe(dir) {
    if (leavingDir || !items.length) return;
    setLeavingDir(dir);
    setTimeout(() => {
      setIdx(i => (i + 1) % items.length);
      setLeavingDir(null);
    }, ANIM_MS);
  }

  const onNope = () => {
    if (!menu || !items.length) return;
  
    // Store the cancelled card's information
    setCancelledCard(items[idx]);
  
    triggerSwipe("left");
    setCanRewind(true); // Enable rewind after cancel
  };
  const onLike  = () => { 
    triggerSwipe("right"); 
    setCanRewind(false); 
    setTimeout(() => alert("Added to Likes!"), ANIM_MS); 
  };
  const onSuper = () => { 
    triggerSwipe("up"); 
    setCanRewind(false);   
    setTimeout(() => alert("Super Like sent!"), ANIM_MS); 
  };

  const onRewind = () => {
    if (leavingDir || !menu || rewinding || !canRewind || !cancelledCard) return;
  
    setRewinding(true);
    setCanRewind(false); // Disable rewind after use
  
    // Use the cancelled card's information for the rewind animation
    setRewindItem(cancelledCard);
  
    setTimeout(() => {
      // Update the index to the cancelled card's position
      const prevIdx = (idx - 1 + menu.length) % menu.length;
      setIdx(prevIdx);
  
      // Clear the temporary states
      setRewindItem(null);
      setCancelledCard(null);
      setRewinding(false);
    }, ANIM_MS); // Match the animation duration
  };

  // Track touch positions
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const handleTouchStart = (e) => {
    setTouchStart(e.targetTouches[0].clientX); // Record the starting X position
  };

  const handleTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX); // Update the current X position
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const diff = touchStart - touchEnd;

    // Determine swipe direction
    if (diff > 50) {
      // Swipe left
      onNope();
    } else if (diff < -50) {
      // Swipe right
      onLike();
    }

    // Reset touch positions
    setTouchStart(null);
    setTouchEnd(null);
  };

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      dialogClassName="tndr-dialog"
      contentClassName="tndr-content bg-transparent border-0 p-0"
      aria-labelledby="menu-tinder-title"
    >
      <Modal.Body className="p-0 d-flex justify-content-center">
        {/* Stage: stacks two cards at fixed size */}
        <div className="tndr-stage">
          {/* Back card (next) — ALWAYS render so it sits behind during swipe */}
          {nextItem && (
            <CardView
              key={`back-${nextItem.id}`}
              item={nextItem}
              tags={(nextItem.cuisine_tags || []).slice(0, 6)}
              className="card-back"
              onDone={onHide}
            />
          )}

          {/* Front card (current) */}
          {item && (
            // <CardView
            //   key={`front-${item.id}`}
            //   item={item}
            //   tags={tags}
            //   className={`card-front ${leavingDir ? `leaving-${leavingDir}` : ""}`}
            //   onDone={onHide}
            // />
            <CardView
              key={`front-${item.id}`}
              item={item}
              tags={tags}
              className={`card-front ${leavingDir ? `leaving-${leavingDir}` : ""} ${rewinding ? "rewinding-left" : ""}`}
              onDone={onHide}
              onTouchStart={handleTouchStart} // Start tracking touch
              onTouchMove={handleTouchMove}  // Track movement
              onTouchEnd={handleTouchEnd}    // Detect swipe direction
            />
            
          )}
        </div>
      </Modal.Body>

      {/* Floating actions */}
      <div className="tndr-fabbar">
        <div className="tndr-fabwrap">
          <ActionCircle type="rewind" onClick={onRewind} disabled={!canRewind} label="Rewind">↩️</ActionCircle>
          <ActionCircle type="nope"  onClick={onNope}  label="Nope"  disabled={!items.length || !!leavingDir}>❌</ActionCircle>
          <ActionCircle type="super" onClick={onSuper} label="Super like" disabled={!items.length || !!leavingDir}>⭐️</ActionCircle>
          <ActionCircle type="like"  onClick={onLike}  label="Like"  disabled={!items.length || !!leavingDir}>💚</ActionCircle>
        </div>
      </div>

      {loading && (
        <div className="position-absolute top-50 start-50 translate-middle">
          <Spinner animation="border" role="status" variant="light" />
        </div>
      )}
    </Modal>
  );
}

function ActionCircle({ children, label, onClick, disabled, type }) {
  return (
    <Button
      variant="dark"
      onClick={onClick}
      disabled={disabled}
      className={`acircle acircle--${type} rounded-circle d-flex align-items-center justify-content-center`}
      style={{ width: 56, height: 56, fontSize: 22 }}
      aria-label={label}
      title={label}
    >
      <span>{children}</span>
    </Button>
  );
}

 