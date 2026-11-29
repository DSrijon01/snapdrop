import { SSLoader } from "@/components/global/theme-logo/SSLoader";

export default function Loading() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center select-none animate-in fade-in duration-300">
      <SSLoader mode="auto" size={140} label />
    </div>
  );
}
