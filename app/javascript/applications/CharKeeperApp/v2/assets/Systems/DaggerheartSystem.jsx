import { createUniqueId } from 'solid-js';

const DAGGER = 'M11 1.2h2a.8.8 0 0 1 .8.8v5.5h2.1a.9.9 0 0 1 .9.9v1a.9.9 0 0 1-.9.9h-1.6v5.4L12 21l-2.3-5.3v-5.4H8.1a.9.9 0 0 1-.9-.9v-1a.9.9 0 0 1 .9-.9h2.1V2a.8.8 0 0 1 .8-.8Z';
const ANGLE = 'rotate(38 12 11)';

export const DaggerheartSystem = (props) => {
  const maskId = createUniqueId();

  return (
    <svg
      width={props.width || props.size || 24}
      height={props.height || props.size || 24}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="white" />
        <path d={DAGGER} transform={ANGLE} fill="black" stroke="black" stroke-width="2.2" stroke-linejoin="round" />
      </mask>
      <path d="M12 22.2C8.5 19.8 1.7 15.1 1.7 10.1a5.4 5.4 0 0 1 10.3-2.4 5.4 5.4 0 0 1 10.3 2.4c0 5-6.8 9.7-10.3 12.1Z" mask={`url(#${maskId})`} />
      <path d={DAGGER} transform={ANGLE} />
    </svg>
  );
};
