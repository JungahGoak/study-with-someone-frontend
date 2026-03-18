import { getTranslation } from "../utils/i18n";

export function MatchingScreen() {
  const t = getTranslation();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 z-20">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Text */}
        <div className="space-y-4">
          <h2 className="pixel-font text-white text-xl sm:text-2xl leading-relaxed">
            {t.findingSomeone}
          </h2>
        </div>
      </div>
    </div>
  );
}