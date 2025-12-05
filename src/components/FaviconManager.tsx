import { useEffect } from "react";
import faviconImage from "../assets/favicon.webp";

export function FaviconManager() {
  useEffect(() => {
    // Set page title
    document.title = "study with someone";

    // Set favicon
    let link: HTMLLinkElement | null = document.querySelector(
      "link[rel~='icon']",
    );
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = faviconImage;

    // Also set apple touch icon
    let appleTouchIcon: HTMLLinkElement | null =
      document.querySelector("link[rel~='apple-touch-icon']");
    if (!appleTouchIcon) {
      appleTouchIcon = document.createElement("link");
      appleTouchIcon.rel = "apple-touch-icon";
      document.head.appendChild(appleTouchIcon);
    }
    appleTouchIcon.href = faviconImage;
  }, []);

  return null;
}