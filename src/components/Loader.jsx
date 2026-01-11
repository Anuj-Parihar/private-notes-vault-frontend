export default function Loader({ size = 24 }) {
  const style = {
    width: `${typeof size === "number" ? size : parseInt(size, 10)}px`,
    height: `${typeof size === "number" ? size : parseInt(size, 10)}px`,
  };
  return (
    <div
      className="flex items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <div
        style={style}
        className="border-4 border-solid rounded-full border-white/20 border-t-white animate-spin"
        aria-hidden
      />
    </div>
  );
}
