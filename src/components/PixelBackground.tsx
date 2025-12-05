import backgroundImage from '../assets/background.webp';

interface PixelBackgroundProps {
  zoom?: boolean;
}

export function PixelBackground({ zoom = false }: PixelBackgroundProps) {
  return (
    <div className="fixed inset-0 bg-black overflow-hidden">
      <img 
        src={backgroundImage} 
        alt="Pixel art background"
        className="w-full h-full object-cover transition-transform duration-2000 ease-in-out"
        style={{ 
          imageRendering: 'pixelated',
          transform: zoom ? 'scale(300)' : 'scale(1)'
        }}
      />
    </div>
  );
}