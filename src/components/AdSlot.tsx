export default function AdSlot({ label = "広告枠（AdSlot プレースホルダー）" }: { label?: string }) {
  return (
    <div
      aria-label="広告枠"
      className="micro-label mb-10 border-y hairline py-6 text-center"
    >
      {label}
    </div>
  );
}
