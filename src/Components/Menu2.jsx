import { useEffect, useMemo, useState } from "react";
import { Modal, Badge, Button, Row, Col, Spinner } from "react-bootstrap";

const PLACEHOLDER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
      <rect width="100%" height="100%" fill="#111"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            fill="#bbb" font-size="32" font-family="system-ui">No image</text>
    </svg>`
  );

export default function MenuTinder({ show, onHide }) {
  const [loading, setLoading] = useState(true);
  const [menu, setMenu] = useState(null);
  const [idx, setIdx] = useState(0);
  const [rewinding, setRewinding] = useState(false);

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
  const item = items[idx] || null;

  function next() {
    setIdx((i) => (i + 1) % Math.max(items.length || 1, 1));
  }
  function previous() {
    setIdx((i) => (i - 1 + (items.length || 1)) % Math.max(items.length || 1, 1));
  }

  const onRewind = () => {
    if (leavingDir || !items.length || rewinding) return;
  
    setRewinding(true);
    setTimeout(() => {
      setIdx((i) => (i - 1 + items.length) % items.length);
      setRewinding(false);
    }, ANIM_MS); // Match the animation duration
  };

  const tags = useMemo(() => (item?.cuisine_tags || []).slice(0, 6), [item]);

  return (
    <Modal
      show={show}
      onHide={onHide}
      fullscreen       // full-screen on all sizes
      contentClassName="bg-black text-light border-0 p-0"  // no gray box/padding
      dialogClassName="m-0"                                 // remove dialog margins
      aria-labelledby="menu-tinder-title"
    >
      {/* Full-height flex column: header (sticky), scroll area, footer (sticky) */}
      <div className="d-flex flex-column vh-100 w-100">

        {/* Sticky top bar with primary name + Close */}
        <div className="tndr-header sticky-top d-flex align-items-center justify-content-between px-3 py-2">
          <div id="menu-tinder-title" className="h4 mb-0 text-truncate">
            {item?.primary_name ?? "—"}
          </div>
          <Button variant="outline-light" size="sm" onClick={onHide}>
            Close
          </Button>
        </div>

        {/* Scrollable content */}
        <div className="flex-grow-1 overflow-auto">
          {/* Image (like Tinder photo) */}
          <div className="ratio ratio-4x3 bg-black">
            <img
              src={PLACEHOLDER /* replace with item?.image_url || PLACEHOLDER */}
              alt={item?.primary_name || ""}
              style={{ objectFit: "cover" }}
            />
          </div>

          {/* Body */}
          <div className="px-3 py-3">
            {/* Name + price line inside content (keep if you still want it) */}
            <div className="d-flex align-items-baseline justify-content-between">
              <div className="h4 mb-1">{item?.primary_name ?? "—"}</div>
              <div className="fw-semibold">
                {item?.price != null ? `$${Number(item.price).toFixed(0)}` : ""}
              </div>
            </div>

            {/* Subline: category + zh */}
            <div className="text-secondary small mb-2">
              {item?.cuisine_category ?? "—"}
              {item?.translations?.zh ? ` • ${item.translations.zh}` : ""}
            </div>

            {/* Description */}
            {item?.description && (
              <div className="mb-2">{item.description}</div>
            )}

            {/* Tags */}
            <div className="d-flex flex-wrap gap-2">
              {tags.map((t) => (
                <Badge key={t} bg="secondary" className="rounded-pill">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky bottom action bar */}
        <div className="tndr-footer sticky-bottom pb-safe">
          <Row className="g-3 px-4 pb-3 pt-2">
            <Col className="d-flex justify-content-between align-items-center">
              <ActionCircle variant="outline-light" onClick={previous} label="Rewind">↩️</ActionCircle>
              <ActionCircle variant="outline-danger" onClick={next} label="Nope">✖️</ActionCircle>
              <ActionCircle variant="outline-primary" onClick={() => alert('Super like!')} label="Super like">⭐️</ActionCircle>
              <ActionCircle variant="outline-success" onClick={() => alert('Like!')} label="Like">💚</ActionCircle>
              <ActionCircle variant="outline-info" onClick={() => alert('Share')} label="Share">📤</ActionCircle>
            </Col>
          </Row>
        </div>
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="position-absolute top-50 start-50 translate-middle">
          <Spinner animation="border" role="status" variant="light" />
        </div>
      )}
    </Modal>
  );
}

function ActionCircle({ children, label, variant = "outline-light", onClick }) {
  return (
    <Button
      variant={variant}
      onClick={onClick}
      className="rounded-circle d-flex align-items-center justify-content-center"
      style={{ width: 56, height: 56, fontSize: 22 }}
      aria-label={label}
      title={label}
    >
      <span>{children}</span>
    </Button>
  );
}
