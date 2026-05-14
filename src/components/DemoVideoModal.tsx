
import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from 'lucide-react';

interface DemoVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DemoVideoModal = ({ isOpen, onClose }: DemoVideoModalProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMuteToggle = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const time = parseFloat(e.target.value);
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const handleRestart = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold text-gray-900">
            LAME Platform Demo - Your Complete Guide to Chemical Logistics
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 p-6 pt-0">
          {/* Video Player Container */}
          <div className="relative w-full bg-black rounded-lg overflow-hidden shadow-xl mb-6">
            <video
              ref={videoRef}
              className="w-full h-[500px] object-cover"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              poster="/placeholder.svg"
            >
              {/* Demo Video Content - In a real scenario, you'd have an actual video file */}
              <source src="/demo-video.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
            
            {/* Video Overlay for Demo Content */}
            {!isPlaying && (
              <div className="absolute inset-0 bg-gradient-to-br from-blue-900/90 to-purple-900/90 flex items-center justify-center">
                <div className="text-center text-white space-y-6 max-w-3xl px-8">
                  <div className="w-24 h-24 mx-auto bg-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                    <Play className="w-12 h-12 ml-2" fill="currentColor" />
                  </div>
                  <h3 className="text-3xl font-bold">Watch How LAME Works</h3>
                  <p className="text-xl text-blue-100 leading-relaxed">
                    See how our comprehensive ERP solution transforms chemical logistics operations with real-time tracking, compliance management, and powerful analytics.
                  </p>
                  
                  {/* Demo Highlights */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                    <div className="text-center p-4 bg-black/20 rounded-lg backdrop-blur-sm">
                      <div className="text-3xl mb-2">🚛</div>
                      <h4 className="font-semibold text-blue-300 mb-2">Fleet Tracking</h4>
                      <p className="text-sm text-gray-300">Real-time GPS monitoring and route optimization</p>
                    </div>
                    <div className="text-center p-4 bg-black/20 rounded-lg backdrop-blur-sm">
                      <div className="text-3xl mb-2">📊</div>
                      <h4 className="font-semibold text-emerald-300 mb-2">Analytics Dashboard</h4>
                      <p className="text-sm text-gray-300">Performance insights and predictive analytics</p>
                    </div>
                    <div className="text-center p-4 bg-black/20 rounded-lg backdrop-blur-sm">
                      <div className="text-3xl mb-2">🛡️</div>
                      <h4 className="font-semibold text-purple-300 mb-2">Compliance Hub</h4>
                      <p className="text-sm text-gray-300">Automated safety checks and documentation</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Video Controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4">
              <div className="flex items-center space-x-4">
                <Button
                  onClick={handlePlayPause}
                  size="sm"
                  className="bg-white/20 hover:bg-white/30 text-white border-0"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                
                <Button
                  onClick={handleRestart}
                  size="sm"
                  variant="ghost"
                  className="text-white hover:bg-white/20"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
                
                {/* Progress Bar */}
                <div className="flex-1 flex items-center space-x-2">
                  <span className="text-xs text-white">{formatTime(currentTime)}</span>
                  <input
                    type="range"
                    min="0"
                    max={duration}
                    value={currentTime}
                    onChange={handleSeek}
                    className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                  />
                  <span className="text-xs text-white">{formatTime(duration)}</span>
                </div>
                
                <Button
                  onClick={handleMuteToggle}
                  size="sm"
                  variant="ghost"
                  className="text-white hover:bg-white/20"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>

          {/* Demo Tutorial Steps */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-6">
            <h4 className="text-lg font-semibold text-gray-900 mb-4">What You'll Learn in This Demo:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">1</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Getting Started</h5>
                    <p className="text-sm text-gray-600">How to log in and navigate the dashboard interface</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">2</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Fleet Management</h5>
                    <p className="text-sm text-gray-600">Track vehicles, monitor routes, and manage drivers</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">3</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Compliance Monitoring</h5>
                    <p className="text-sm text-gray-600">Set up safety protocols and regulatory compliance</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-orange-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">4</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Analytics & Reports</h5>
                    <p className="text-sm text-gray-600">Generate insights and performance reports</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">5</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Customer Management</h5>
                    <p className="text-sm text-gray-600">Handle customer relationships and service requests</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-teal-600 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">6</div>
                  <div>
                    <h5 className="font-semibold text-gray-900">Advanced Features</h5>
                    <p className="text-sm text-gray-600">Inventory management and document handling</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Call to Action */}
          <div className="mt-6 text-center">
            <Button 
              onClick={() => {
                onClose();
                // In a real app, this would navigate to login
                window.location.href = '/login';
              }}
              size="lg"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-full shadow-lg"
            >
              Start Your Free Trial Now
            </Button>
            <p className="text-sm text-gray-600 mt-2">No credit card required • 14-day free trial</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DemoVideoModal;
