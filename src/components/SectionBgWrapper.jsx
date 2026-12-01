import { useState, useEffect, useRef } from 'react';
import './SectionBgWrapper.css';

export default function SectionBgWrapper({ sectionBg, children }) {
  const useImage =
    Boolean(sectionBg?.useImage) && Boolean(sectionBg?.imageUrl?.trim());
  const imageUrl = useImage ? sectionBg.imageUrl.trim() : '';

  const [aspectRatio, setAspectRatio] = useState(null);
  const [computedMinHeight, setComputedMinHeight] = useState(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!useImage || !imageUrl) {
      setAspectRatio(null);
      setComputedMinHeight(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        setAspectRatio(img.naturalWidth / img.naturalHeight);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setAspectRatio(null);
      }
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [useImage, imageUrl]);

  useEffect(() => {
    if (!useImage || !aspectRatio || !wrapperRef.current) {
      setComputedMinHeight(null);
      return;
    }

    const updateProportionalHeight = () => {
      if (!wrapperRef.current) return;
      const containerWidth = wrapperRef.current.getBoundingClientRect().width;
      if (containerWidth > 0) {
        // Calcula la altura exacta que requiere la imagen para mostrarse completa verticalmente al 100% del ancho
        const proportionalHeight = Math.round(containerWidth / aspectRatio);
        setComputedMinHeight(proportionalHeight);
      }
    };

    updateProportionalHeight();

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        updateProportionalHeight();
      });
      resizeObserver.observe(wrapperRef.current);
    } else {
      window.addEventListener('resize', updateProportionalHeight);
    }

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateProportionalHeight);
      }
    };
  }, [useImage, aspectRatio]);

  if (!useImage) {
    return <>{children}</>;
  }

  const rawOpacity = Number(sectionBg?.overlayOpacity);
  const opacity = Number.isFinite(rawOpacity)
    ? Math.min(0.95, Math.max(0, rawOpacity / 100))
    : 0.55;

  const wrapperStyle = {
    backgroundImage: `url("${imageUrl}")`,
    '--section-bg-overlay': opacity,
    ...(aspectRatio ? { '--section-bg-aspect': `${aspectRatio}` } : {}),
    ...(computedMinHeight ? { minHeight: `${computedMinHeight}px` } : {}),
  };

  return (
    <div
      ref={wrapperRef}
      className="section-with-bg-image section-bg-full-portrait"
      style={wrapperStyle}
    >
      <div className="section-bg-overlay-layer" aria-hidden="true" />
      <div className="section-bg-content-layer">{children}</div>
    </div>
  );
}
