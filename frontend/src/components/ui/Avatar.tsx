import { cn, initials } from "@/lib/utils";

type Props = {
  firstName: string;
  lastName: string;
  color?: string | null;
  imageUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
};

export function Avatar({
  firstName,
  lastName,
  color,
  imageUrl,
  size = "md",
  className,
}: Props) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={`${firstName} ${lastName}`}
        className={cn("inline-flex shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-slate-800", sizes[size], className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-800",
        sizes[size],
        className
      )}
      style={{ backgroundColor: color || "#0f766e" }}
      aria-hidden
    >
      {initials(firstName, lastName)}
    </div>
  );
}
