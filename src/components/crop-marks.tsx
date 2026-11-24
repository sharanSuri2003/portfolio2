import { cn } from "@/lib/utils";

/**
 * Registration marks for the album sheet. Four small L-brackets drawn in
 * currentColor, so they are Void Black on paper and Bone Cream on the black
 * band with no extra rule. They read as trim marks on a printed sheet.
 */
const base: React.CSSProperties = {
  position: "absolute",
  width: 14,
  height: 14,
  borderColor: "currentColor",
  borderStyle: "solid",
  borderWidth: 0,
};

export default function CropMarks({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute z-0", className)}
    >
      <span
        style={{ ...base, top: 0, left: 0, borderTopWidth: 1, borderLeftWidth: 1 }}
      />
      <span
        style={{ ...base, top: 0, right: 0, borderTopWidth: 1, borderRightWidth: 1 }}
      />
      <span
        style={{
          ...base,
          bottom: 0,
          left: 0,
          borderBottomWidth: 1,
          borderLeftWidth: 1,
        }}
      />
      <span
        style={{
          ...base,
          bottom: 0,
          right: 0,
          borderBottomWidth: 1,
          borderRightWidth: 1,
        }}
      />
    </span>
  );
}
