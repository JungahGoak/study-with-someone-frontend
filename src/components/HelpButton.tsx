import { useState } from "react";
import {
  X,
  Wifi,
  Camera,
  Users,
  AlertTriangle,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "./ui/button";
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { useTranslation } from "../utils/i18n";
import image1 from "figma:asset/3e30b03941b485099baf05622054357363e14f7f.png";
import image2 from "figma:asset/0537ba3aba1851a7658a0186696d7c0c0edb38c8.png";

export function HelpButton() {
  const [isOpen, setIsOpen] = useState(false);
  const t = useTranslation();

  return (
    <>
      {/* Help Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-50 w-12 h-12 md:w-14 md:h-14 bg-black border-3 md:border-4 border-white rounded-md pixel-border flex items-center justify-center hover:bg-white/10 transition-colors shadow-[4px_4px_0px_0px_rgba(255,255,255,0.5)] hover:scale-110 active:scale-95"
      >
        <span className="pixel-font text-white text-lg md:text-xl">
          ?
        </span>
      </button>

      {/* Help Dialog */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50"
              onClick={() => setIsOpen(false)}
            />

            {/* Dialog */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div
                className="bg-black border-4 md:border-8 border-white pixel-border p-4 md:p-6 max-w-2xl w-full max-h-[85vh] md:max-h-[80vh] overflow-y-auto pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4 md:mb-6 pb-3 md:pb-4 border-b-3 md:border-b-4 border-white/30">
                  <h2 className="pixel-font text-white text-base md:text-lg">
                    {t.helpTitle}
                  </h2>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-8 h-8 md:w-10 md:h-10 bg-red-600 border-3 md:border-4 border-white rounded-md pixel-border flex items-center justify-center hover:bg-red-700 transition-colors"
                  >
                    <X className="w-5 h-5 md:w-6 md:h-6 text-white" />
                  </button>
                </div>

                {/* Content */}
                <div className="space-y-4 md:space-y-6 pixel-font text-white/80 text-[10px] md:text-[10px] leading-relaxed">
                  {/* 서비스 소개 */}
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-white flex items-center gap-2 text-xs md:text-sm">
                      <BookOpen className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
                      {t.serviceIntroTitle}
                    </h3>
                    <div className="bg-white/5 rounded-lg p-3 md:p-4 space-y-3 text-xs md:text-sm">
                      <p className="text-white">
                        {t.serviceIntroContent.split('\n').map((line, i) => (
                          <span key={i}>
                            {line}
                            {i < t.serviceIntroContent.split('\n').length - 1 && <br />}
                          </span>
                        ))}
                      </p>
                    </div>
                  </div>

                  {/* 작동 방식 */}
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-white flex items-center gap-2 text-xs md:text-sm">
                      <Users className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                      {t.howItWorksTitle}
                    </h3>
                    <div className="bg-white/5 rounded-lg p-3 md:p-4 space-y-3 text-xs md:text-sm">
                      {/* 양방향이 아님 */}
                      <div className="space-y-2">
                        <p className="text-white/90">
                          {t.notBidirectional}
                        </p>
                        <div className="flex justify-center py-2">
                          <ImageWithFallback
                            src={image1}
                            alt="Not bidirectional"
                            className="max-w-[200px] md:max-w-[250px] w-full h-auto"
                          />
                        </div>
                      </div>

                      {/* 순환 구조 */}
                      <div className="space-y-2">
                        <p className="text-white/90">
                          {t.circularConnection.split('\n').map((line, i) => (
                            <span key={i}>
                              {line}
                              {i < t.circularConnection.split('\n').length - 1 && <br />}
                            </span>
                          ))}
                        </p>
                        <div className="flex justify-center py-2">
                          <ImageWithFallback
                            src={image2}
                            alt="Circular connection"
                            className="max-w-[280px] md:max-w-[320px] w-full h-auto"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* FAQ */}
                  <div className="space-y-2 md:space-y-3">
                    <h3 className="text-white flex items-center gap-2 text-xs md:text-sm">
                      <AlertTriangle className="w-4 h-4 md:w-5 md:h-5 text-yellow-400" />
                      {t.faqTitle}
                    </h3>

                    {/* 영상/오디오 문제 */}
                    <div className="bg-white/5 rounded-lg p-3 md:p-4 space-y-2">
                      <div className="flex items-start gap-2">
                        <Camera className="w-4 h-4 md:w-5 md:h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1 text-xs md:text-sm">
                          <p className="text-white">
                            {t.videoAudioIssueTitle}
                          </p>
                          <ul className="list-disc list-inside space-y-1 ml-2 text-white/70">
                            <li>{t.videoAudioIssue1}</li>
                            <li>
                              {t.videoAudioIssue2.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.videoAudioIssue2.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                            <li>
                              {t.videoAudioIssue3.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.videoAudioIssue3.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* 연결 문제 */}
                    <div className="bg-white/5 rounded-lg p-3 md:p-4 space-y-2">
                      <div className="flex items-start gap-2">
                        <Wifi className="w-4 h-4 md:w-5 md:h-5 text-green-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1 text-xs md:text-sm">
                          <p className="text-white">
                            {t.connectionIssueTitle}
                          </p>
                          <ul className="list-disc list-inside space-y-1 ml-2 text-white/70">
                            <li>{t.connectionIssue1}</li>
                            <li>
                              {t.connectionIssue2.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.connectionIssue2.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                            <li>
                              {t.connectionIssue3.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.connectionIssue3.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* 사용 관련 */}
                    <div className="bg-white/5 rounded-lg p-3 md:p-4 space-y-2">
                      <div className="flex items-start gap-2">
                        <Users className="w-4 h-4 md:w-5 md:h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                        <div className="space-y-1 text-xs md:text-sm">
                          <p className="text-white">
                            {t.usageTitle}
                          </p>
                          <ul className="list-disc list-inside space-y-1 ml-2 text-white/70">
                            <li>
                              {t.usage1.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.usage1.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                            <li>
                              {t.usage2.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.usage2.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                            <li>
                              {t.usage3.split('\n').map((line, i) => (
                                <span key={i}>
                                  {line}
                                  {i < t.usage3.split('\n').length - 1 && <br />}
                                </span>
                              ))}
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Close Button */}
                <div className="mt-4 md:mt-6 pt-3 md:pt-4 border-t-3 md:border-t-4 border-white/10">
                  <Button
                    onClick={() => setIsOpen(false)}
                    className="w-full pixel-font text-xs bg-white hover:bg-gray-200 text-black border-3 md:border-4 border-white pixel-border h-10 md:h-12 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.3)] md:shadow-[8px_8px_0px_0px_rgba(255,255,255,0.3)]"
                  >
                    {t.close}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}