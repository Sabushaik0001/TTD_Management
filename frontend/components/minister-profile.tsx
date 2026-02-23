import Image from "next/image";

export function MinisterProfile({ compact = false }: { compact?: boolean }) {
  const size = compact ? 56 : 96;

  return (
    <div className="flex items-center gap-3">
      <div
        className="relative flex-shrink-0 rounded-full overflow-hidden ring-2 ring-[#C5A100] ring-offset-2 ring-offset-[#003366]"
        style={{ width: size, height: size }}
      >
        <Image
          src="/assets/Kolusus_partha_sarithi.jpg"
          alt="Kolusu Partha Sarathi"
          fill
          className="object-cover object-top"
          priority
        />
      </div>
      <div className="text-right hidden sm:block">
        <p className={`font-bold text-[#C5A100] leading-tight ${compact ? "text-xs" : "text-sm"}`}>
          Kolusu Partha Sarathi
        </p>
        <p className={`text-white leading-snug ${compact ? "text-[10px]" : "text-xs"}`}>
          Minister of Housing
        </p>
        <p className={`text-white leading-snug ${compact ? "text-[10px]" : "text-xs"}`}>
          Minister of I&PR
        </p>
        <p className={`text-gray-300 leading-snug ${compact ? "text-[10px]" : "text-xs"}`}>
          Govt. of Andhra Pradesh
        </p>
      </div>
    </div>
  );
}
