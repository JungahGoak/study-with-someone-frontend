import backgroundImage from 'figma:asset/021c7baf7d9107e7f686b0a395992492220b2f94.png';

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
          transform: zoom ? 'scale(60)' : 'scale(1)'
        }}
      />
    </div>
  );
}