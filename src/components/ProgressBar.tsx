import { motion } from "framer-motion";

export function ProgressBar({ value, tone = "blue" }: { value: number; tone?: "blue" | "green" }) {
  const fill =
    tone === "green"
      ? "linear-gradient(90deg,#10b981,#34d399)"
      : "linear-gradient(90deg,#3b5bff,#6a8bff)";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
      <motion.div
        className="h-full rounded-full"
        style={{ background: fill, boxShadow: "0 0 12px rgba(106,139,255,0.6)" }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ type: "spring", stiffness: 90, damping: 20 }}
      />
    </div>
  );
}
