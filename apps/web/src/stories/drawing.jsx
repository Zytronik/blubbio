export const STAR = 'var(--colors-sky-star)';
export const INK = 'var(--colors-sky-ink)';
export const PINK = 'var(--colors-mode-multiplayer)';
export const TEAL = 'var(--colors-mode-singleplayer)';
export const YELLOW = 'var(--colors-mode-config)';
export const LINE = 'var(--colors-sky-line)';

export const Panel = ({ children, columns = 'repeat(auto-fit, minmax(150px, 1fr))', older }) => (
  <div
    className="sb-unstyled"
    data-galaxy={older ? undefined : ''}
    style={{
      '--planet': PINK,
      '--pop': PINK,
      display: 'grid',
      gridTemplateColumns: columns,
      gap: '32px 24px',
      alignItems: 'end',
      padding: '28px',
      marginBlock: '12px 40px',
      borderRadius: '24px',
      background: 'var(--colors-bg-canvas)',
      color: 'var(--colors-fg-default)',
      fontFamily: older ? 'var(--fonts-body)' : 'var(--fonts-galaxy)',
      overflow: 'auto hidden',
    }}
  >
    {children}
  </div>
);

export const Item = ({ name, note, wide, children }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      minWidth: 0,
      gridColumn: wide ? '1 / -1' : undefined,
      textAlign: 'center',
    }}
  >
    {children}
    <div style={{ fontSize: '13px', lineHeight: 1.4 }}>
      <b>{name}</b>
      {note && <div style={{ opacity: 0.7 }}>{note}</div>}
    </div>
  </div>
);

export const Shape = ({ style, className, children }) => (
  <div
    className={className}
    style={{ display: 'grid', placeItems: 'center', background: STAR, color: INK, ...style }}
  >
    {children}
  </div>
);
