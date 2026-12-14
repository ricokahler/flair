// Small line icons, drawn in currentColor so they take the text color.

const icon = (size: number, body: React.ReactNode, viewBox = '0 0 20 20') => (
  <svg
    viewBox={viewBox}
    width={size}
    height={size}
    aria-hidden="true"
    focusable="false"
  >
    {body}
  </svg>
);

export const GitHub = ({ size = 18 }: { size?: number }) =>
  icon(
    size,
    <path
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82A7.65 7.65 0 0 1 8 3.87c.68 0 1.36.09 2 .26 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
    />,
    '0 0 16 16',
  );

export const Arrow = ({ size = 18 }: { size?: number }) =>
  icon(
    size,
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      d="M4 10h11M11 5l5 5-5 5"
    />,
  );

export const Down = ({ size = 18 }: { size?: number }) =>
  icon(
    size,
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      d="M10 3v13M5 11l5 5 5-5"
    />,
  );

export const System = () =>
  icon(
    16,
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      d="M2.5 4h15v9.5h-15zM7 17h6M10 13.5V17"
    />,
  );

export const Sun = () =>
  icon(
    16,
    <>
      <circle cx="10" cy="10" r="3.6" fill="currentColor" />
      <path
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"
      />
    </>,
  );

export const Moon = () =>
  icon(
    16,
    <path
      fill="currentColor"
      d="M16.6 12.6A7.2 7.2 0 0 1 7.4 3.4a7.2 7.2 0 1 0 9.2 9.2Z"
    />,
  );

export const Menu = () =>
  icon(
    18,
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      d="M3 5h14M3 10h14M3 15h14"
    />,
  );

export const Close = () =>
  icon(
    18,
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      d="M4 4l12 12M16 4L4 16"
    />,
  );
