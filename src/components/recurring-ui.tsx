import type React from "react";
const inputCls =
  "flex h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100";
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input {...props} className={inputCls + " " + (props.className || "")} />
  );
}
export function Label(props: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className="mb-1 block text-sm font-medium" />;
}
export function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string },
) {
  const { variant, ...rest } = props;
  const cls =
    variant === "destructive"
      ? "bg-red-600 text-white"
      : variant === "outline"
        ? "border border-slate-600 text-slate-100"
        : "bg-emerald-500 text-slate-950";
  return (
    <button
      {...rest}
      className={
        "rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-50 " + cls
      }
    />
  );
}
export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60">
      {children}
    </div>
  );
}
export function CardHeader({ children }: { children: React.ReactNode }) {
  return <div className="p-5 pb-0">{children}</div>;
}
export function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-semibold">{children}</h2>;
}
export function CardContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className || "p-5"}>{children}</div>;
}
