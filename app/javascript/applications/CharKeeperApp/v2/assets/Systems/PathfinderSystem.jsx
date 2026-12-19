export const PathfinderSystem = (props) => (
  <svg
    width={props.width || props.size || 24}
    height={props.height || props.size || 24}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      fill-rule="evenodd"
      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 2.7a7.4 7.4 0 0 1 6.3 6.3h-1.4a1 1 0 0 0 0 2h1.4a7.4 7.4 0 0 1-6.3 6.3v-1.4a1 1 0 0 0-2 0v1.4A7.4 7.4 0 0 1 4.7 13h1.4a1 1 0 0 0 0-2H4.7A7.4 7.4 0 0 1 11 4.7v1.4a1 1 0 0 0 2 0V4.7Z"
    />
    <path
      fill-rule="evenodd"
      d="m16.7 7.3-2.6 6.8-6.8 2.6 2.6-6.8 6.8-2.6ZM12 10.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2Z"
    />
  </svg>
);
