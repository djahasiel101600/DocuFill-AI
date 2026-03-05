
import React, { useRef, useState, useCallback, useEffect } from 'react';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onCancel: () => void;
}

interface CameraSettings {
  deviceId: string;
  zoom: number;
  focusMode: string;
  torch: boolean;
  exposureCompensation: number;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [capabilities, setCapabilities] = useState<MediaTrackCapabilities | null>(null);
  const [settings, setSettings] = useState<CameraSettings>({
    deviceId: '',
    zoom: 1,
    focusMode: 'continuous',
    torch: false,
    exposureCompensation: 0,
  });
  const [showSettings, setShowSettings] = useState(false);

  const getDevices = useCallback(async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(device => device.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !settings.deviceId) {
        setSettings(prev => ({ ...prev, deviceId: videoDevices[0].deviceId }));
      }
    } catch (err) {
      console.error("Error listing devices:", err);
    }
  }, [settings.deviceId]);

  const startCamera = useCallback(async () => {
    try {
      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: settings.deviceId ? { exact: settings.deviceId } : undefined,
          facingMode: settings.deviceId ? undefined : 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        const track = stream.getVideoTracks()[0];
        if (track && track.getCapabilities) {
          const caps = track.getCapabilities() as any;
          setCapabilities(caps);
          
          // Apply initial settings if supported
          const initialConstraints: any = {};
          if (caps.focusMode?.includes('continuous')) initialConstraints.focusMode = 'continuous';
          if (caps.zoom) initialConstraints.zoom = settings.zoom;
          
          if (Object.keys(initialConstraints).length > 0) {
            await track.applyConstraints({ advanced: [initialConstraints] } as any);
          }
        }
      }
    } catch (err) {
      setError("Unable to access camera. Please ensure permissions are granted.");
      console.error(err);
    }
  }, [settings.deviceId]);

  useEffect(() => {
    getDevices();
  }, [getDevices]);

  useEffect(() => {
    startCamera();
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [startCamera]);

  const applyAdvancedConstraint = async (key: string, value: any) => {
    const stream = videoRef.current?.srcObject as MediaStream;
    const track = stream?.getVideoTracks()[0];
    if (track && capabilities) {
      try {
        await track.applyConstraints({
          advanced: [{ [key]: value }]
        } as any);
        setSettings(prev => ({ ...prev, [key]: value }));
      } catch (err) {
        console.error(`Failed to apply ${key}:`, err);
      }
    }
  };

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onCapture(dataUrl);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col items-center justify-center">
      <div className="relative w-full h-full max-w-4xl bg-black overflow-hidden flex flex-col">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/60 to-transparent">
          <button onClick={onCancel} className="text-white p-2 hover:bg-white/20 rounded-full transition-colors">
            <i className="fas fa-arrow-left text-xl"></i>
          </button>
          <div className="flex items-center space-x-4">
            {(capabilities as any)?.torch && (
              <button 
                onClick={() => applyAdvancedConstraint('torch', !settings.torch)}
                className={`p-2 rounded-full transition-colors ${settings.torch ? 'bg-yellow-400 text-black' : 'text-white hover:bg-white/20'}`}
              >
                <i className={`fas ${settings.torch ? 'fa-lightbulb' : 'fa-lightbulb'}`}></i>
              </button>
            )}
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-full transition-colors ${showSettings ? 'bg-indigo-600 text-white' : 'text-white hover:bg-white/20'}`}
            >
              <i className="fas fa-cog text-xl"></i>
            </button>
          </div>
        </div>

        {/* Video Preview */}
        <div className="flex-1 relative flex items-center justify-center">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            className="w-full h-full object-contain"
          />
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Focus Indicator Overlay (Visual only) */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-32 h-32 border-2 border-white/30 rounded-lg"></div>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="absolute right-4 top-20 bottom-32 w-72 bg-black/80 backdrop-blur-md rounded-2xl p-6 text-white z-20 overflow-y-auto border border-white/10 animate-fadeIn">
            <h3 className="text-sm font-bold uppercase tracking-widest mb-6 text-indigo-400">Camera Settings</h3>
            
            <div className="space-y-6">
              {/* Device Selection */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Input Device</label>
                <select 
                  value={settings.deviceId}
                  onChange={(e) => setSettings(prev => ({ ...prev, deviceId: e.target.value }))}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  {devices.map(device => (
                    <option key={device.deviceId} value={device.deviceId} className="bg-slate-900">
                      {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Zoom Slider */}
              {(capabilities as any)?.zoom && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Zoom</label>
                    <span className="text-[10px] font-mono">{settings.zoom.toFixed(1)}x</span>
                  </div>
                  <input 
                    type="range"
                    min={(capabilities as any).zoom.min}
                    max={(capabilities as any).zoom.max}
                    step={0.1}
                    value={settings.zoom}
                    onChange={(e) => applyAdvancedConstraint('zoom', parseFloat(e.target.value))}
                    className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              )}

              {/* Focus Mode */}
              {(capabilities as any)?.focusMode && (
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Focus Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(capabilities as any).focusMode.map((mode: string) => (
                      <button
                        key={mode}
                        onClick={() => applyAdvancedConstraint('focusMode', mode)}
                        className={`px-2 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all ${
                          settings.focusMode === mode ? 'bg-indigo-600 text-white' : 'bg-white/10 text-slate-400 hover:bg-white/20'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Exposure Compensation */}
              {(capabilities as any)?.exposureCompensation && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Exposure</label>
                    <span className="text-[10px] font-mono">{settings.exposureCompensation > 0 ? '+' : ''}{settings.exposureCompensation}</span>
                  </div>
                  <input 
                    type="range"
                    min={(capabilities as any).exposureCompensation.min}
                    max={(capabilities as any).exposureCompensation.max}
                    step={(capabilities as any).exposureCompensation.step || 1}
                    value={settings.exposureCompensation}
                    onChange={(e) => applyAdvancedConstraint('exposureCompensation', parseInt(e.target.value))}
                    className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="p-8 flex items-center justify-around bg-gradient-to-t from-black/80 to-transparent">
          <div className="w-12"></div> {/* Spacer */}
          
          <button 
            onClick={capture}
            className="w-20 h-20 rounded-full bg-white flex items-center justify-center group active:scale-90 transition-all duration-200"
          >
            <div className="w-16 h-16 rounded-full border-4 border-black/10 group-hover:border-black/20 transition-all"></div>
          </button>

          <div className="w-12 flex justify-center">
             {/* Preview of last capture could go here */}
          </div>
        </div>

        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-white bg-black/90 z-50">
            <div className="max-w-xs">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-exclamation-triangle text-2xl text-red-500"></i>
              </div>
              <h3 className="text-lg font-bold mb-2">Camera Error</h3>
              <p className="text-sm text-slate-400 mb-6">{error}</p>
              <button 
                onClick={onCancel}
                className="w-full py-3 bg-white text-black rounded-xl font-bold hover:bg-slate-200 transition-colors"
              >
                Go Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
