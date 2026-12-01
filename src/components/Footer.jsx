export default function Footer({ footer, dateDisplay, hasBgImage = false }) {
  if (!footer || footer.enabled === false) {
    return null;
  }

  const monogram = footer.monogram ?? '';
  const closingText = footer.closingText ?? '';
  const showDate = footer.showDate !== false && Boolean(dateDisplay);
  const subText = footer.subText ?? '';

  const subtitleParts = [];
  if (closingText.trim()) subtitleParts.push(closingText.trim());
  if (showDate) subtitleParts.push(dateDisplay.trim());

  return (
    <footer
      style={{
        backgroundColor: hasBgImage ? 'transparent' : 'var(--bg-secondary)',
        borderTop: hasBgImage ? 'none' : '1px solid var(--border-light)',
        padding: '3.5rem 1.5rem',
        textAlign: 'center',
      }}
    >
      {monogram.trim() && (
        <p
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '2.2rem',
            color: hasBgImage ? '#ffffff' : 'var(--accent-primary)',
            marginBottom: '0.5rem',
          }}
        >
          {monogram}
        </p>
      )}

      {subtitleParts.length > 0 && (
        <p
          style={{
            fontSize: '0.75rem',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: hasBgImage ? 'rgba(255, 255, 255, 0.9)' : 'var(--text-secondary)',
          }}
        >
          {subtitleParts.join(' — ')}
        </p>
      )}

      {subText.trim() && (
        <p
          style={{
            fontSize: '0.78rem',
            marginTop: '0.75rem',
            color: hasBgImage ? 'rgba(255, 255, 255, 0.8)' : 'var(--text-secondary)',
            opacity: 0.85,
          }}
        >
          {subText}
        </p>
      )}
    </footer>
  );
}
