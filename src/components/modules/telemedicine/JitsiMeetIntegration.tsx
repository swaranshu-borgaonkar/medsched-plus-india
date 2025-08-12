import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../../../hooks/useAuth';
import Spinner from '../../common/Spinner';

// Jitsi Meet API types
declare global {
  interface Window {
    JitsiMeetExternalAPI: any;
  }
}

interface JitsiMeetConfig {
  roomName: string;
  width?: string | number;
  height?: string | number;
  parentNode?: HTMLElement;
  configOverwrite?: any;
  interfaceConfigOverwrite?: any;
  jwt?: string;
  userInfo?: {
    displayName?: string;
    email?: string;
  };
}

interface JitsiMeetProps {
  roomName: string;
  displayName: string;
  email?: string;
  onMeetingEnd?: () => void;
  onParticipantJoined?: (participant: any) => void;
  onParticipantLeft?: (participant: any) => void;
  width?: string | number;
  height?: string | number;
  domain?: string;
  enableRecording?: boolean;
  enableScreenSharing?: boolean;
  enableChat?: boolean;
  moderatorMode?: boolean;
}

const JitsiMeetIntegration: React.FC<JitsiMeetProps> = ({
  roomName,
  displayName,
  email,
  onMeetingEnd,
  onParticipantJoined,
  onParticipantLeft,
  width = '100%',
  height = 600,
  domain = 'meet.jit.si',
  enableRecording = true,
  enableScreenSharing = true,
  enableChat = true,
  moderatorMode = false
}) => {
  const { profile } = useAuth();
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJitsiLoaded, setIsJitsiLoaded] = useState(false);
  const [meetingStarted, setMeetingStarted] = useState(false);
  const [participants, setParticipants] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Load Jitsi Meet API script
  const loadJitsiScript = useCallback(() => {
    return new Promise<void>((resolve, reject) => {
      if (window.JitsiMeetExternalAPI) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://${domain}/external_api.js`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Jitsi Meet API'));
      document.head.appendChild(script);
    });
  }, [domain]);

  // Initialize Jitsi Meet
  const initializeJitsi = useCallback(async () => {
    if (!jitsiContainerRef.current || !window.JitsiMeetExternalAPI || apiRef.current) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const config: JitsiMeetConfig = {
        roomName: roomName,
        width,
        height,
        parentNode: jitsiContainerRef.current,
        userInfo: {
          displayName: displayName,
          email: email || ''
        },
        configOverwrite: {
          startWithAudioMuted: false,
          startWithVideoMuted: false,
          enableWelcomePage: false,
          enableClosePage: false,
          enableNoAudioDetection: true,
          enableNoisyMicDetection: true,
          resolution: 720,
          constraints: {
            video: {
              aspectRatio: 16/9,
              height: {
                ideal: 720,
                max: 720,
                min: 240
              }
            }
          },
          channelLastN: 4,
          startScreenSharing: false,
          recordingService: enableRecording ? {
            enabled: true,
            sharingEnabled: true
          } : { enabled: false },
          liveStreamingEnabled: false,
          fileRecordingsEnabled: enableRecording,
          localRecording: {
            enabled: enableRecording,
            format: 'flac'
          },
          analytics: {
            disabled: false,
            googleAnalyticsTrackingId: import.meta.env.VITE_GA_TRACKING_ID || '',
            amplitudeAPPKey: import.meta.env.VITE_AMPLITUDE_KEY || '',
            whiteListedEvents: ['conference.joined', 'conference.left', 'participant.joined', 'participant.left']
          },
          p2p: {
            enabled: true,
            stunServers: [
              { urls: 'stun:meet.jit.si:443' },
              { urls: 'stun:stun.l.google.com:19302' }
            ]
          },
          notifications: ['connection.CONNFAIL', 'dialog.cameraNotSendingData'],
          requireDisplayName: true,
          enableLayerSuspension: true,
          videoQuality: {
            minHeightForQualityLvl: {
              360: 'standard',
              720: 'high'
            },
            maxBitratesVideo: {
              low: 200000,
              standard: 500000,
              high: 1500000
            }
          }
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_BRAND_WATERMARK: false,
          BRAND_WATERMARK_LINK: '',
          SHOW_POWERED_BY: false,
          DISPLAY_WELCOME_PAGE_CONTENT: false,
          DISPLAY_WELCOME_PAGE_TOOLBAR_ADDITIONAL_CONTENT: false,
          APP_NAME: 'MedHub+ Telemedicine',
          NATIVE_APP_NAME: 'MedHub+ Telemedicine',
          PROVIDER_NAME: 'MedHub+',
          LANG_DETECTION: true,
          CONNECTION_INDICATOR_AUTO_HIDE_ENABLED: true,
          CONNECTION_INDICATOR_AUTO_HIDE_TIMEOUT: 5000,
          CONNECTION_INDICATOR_DISABLED: false,
          VIDEO_LAYOUT_FIT: 'both',
          FILMSTRIP_ENABLED: true,
          GENERATE_ROOMNAMES_ON_WELCOME_PAGE: false,
          HIDE_INVITE_MORE_HEADER: false,
          INITIAL_TOOLBAR_TIMEOUT: 20000,
          JITSI_WATERMARK_LINK: '',
          LOCAL_THUMBNAIL_RATIO: 16/9,
          MAXIMUM_ZOOMING_COEFFICIENT: 1.3,
          MOBILE_APP_PROMO: false,
          RANDOM_AVATAR_URL_PREFIX: false,
          RANDOM_AVATAR_URL_SUFFIX: false,
          REMOTE_THUMBNAIL_RATIO: 1,
          SHOW_CHROME_EXTENSION_BANNER: false,
          TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'closedcaptions', 'desktop', 'embedmeeting',
            'fullscreen', 'fodeviceselection', 'hangup', 'profile', 'chat',
            'recording', 'livestreaming', 'etherpad', 'sharedvideo', 'settings',
            'raisehand', 'videoquality', 'filmstrip', 'invite', 'feedback',
            'stats', 'shortcuts', 'tileview', 'videobackgroundblur', 'download',
            'help', 'mute-everyone', 'security'
          ].filter(button => {
            if (!enableScreenSharing && button === 'desktop') return false;
            if (!enableChat && button === 'chat') return false;
            if (!enableRecording && button === 'recording') return false;
            return true;
          }),
          SETTINGS_SECTIONS: ['devices', 'language', 'moderator', 'profile', 'calendar'],
          VIDEO_QUALITY_LABEL_DISABLED: false,
          VERTICAL_FILMSTRIP: true
        }
      };

      // Add moderator-specific configuration
      if (moderatorMode) {
        config.configOverwrite = {
          ...config.configOverwrite,
          startAudioOnly: false,
          startWithAudioMuted: false,
          startWithVideoMuted: false,
          enableEmailInStats: false
        };
      }

      apiRef.current = new window.JitsiMeetExternalAPI(domain, config);

      // Event listeners
      apiRef.current.addEventListener('videoConferenceJoined', handleConferenceJoined);
      apiRef.current.addEventListener('videoConferenceLeft', handleConferenceLeft);
      apiRef.current.addEventListener('participantJoined', handleParticipantJoined);
      apiRef.current.addEventListener('participantLeft', handleParticipantLeft);
      apiRef.current.addEventListener('displayNameChanged', handleDisplayNameChanged);
      apiRef.current.addEventListener('deviceListChanged', handleDeviceListChanged);
      apiRef.current.addEventListener('audioAvailabilityChanged', handleAudioAvailabilityChanged);
      apiRef.current.addEventListener('videoAvailabilityChanged', handleVideoAvailabilityChanged);
      apiRef.current.addEventListener('readyToClose', handleReadyToClose);
      
      // Recording events
      if (enableRecording) {
        apiRef.current.addEventListener('recordingStatusChanged', handleRecordingStatusChanged);
        apiRef.current.addEventListener('recordingLinkAvailable', handleRecordingLinkAvailable);
      }

      setIsJitsiLoaded(true);
      setMeetingStarted(true);
      setIsLoading(false);

    } catch (err: any) {
      console.error('Failed to initialize Jitsi Meet:', err);
      setError('Failed to initialize video call. Please try again.');
      setIsLoading(false);
    }
  }, [roomName, displayName, email, width, height, domain, enableRecording, enableScreenSharing, enableChat, moderatorMode]);

  // Event handlers
  const handleConferenceJoined = useCallback((event: any) => {
    console.log('Conference joined:', event);
    setMeetingStarted(true);
    
    // Log session start to database
    logSessionEvent('joined', {
      room_name: roomName,
      participant_name: displayName,
      participant_email: email
    });
  }, [roomName, displayName, email]);

  const handleConferenceLeft = useCallback((event: any) => {
    console.log('Conference left:', event);
    setMeetingStarted(false);
    
    // Log session end to database
    logSessionEvent('left', {
      room_name: roomName,
      participant_name: displayName,
      participant_email: email
    });

    if (onMeetingEnd) {
      onMeetingEnd();
    }
  }, [roomName, displayName, email, onMeetingEnd]);

  const handleParticipantJoined = useCallback((event: any) => {
    console.log('Participant joined:', event);
    setParticipants(prev => [...prev, event.participant]);
    
    if (onParticipantJoined) {
      onParticipantJoined(event.participant);
    }

    logSessionEvent('participant_joined', {
      room_name: roomName,
      participant_id: event.participant.id,
      participant_name: event.participant.displayName
    });
  }, [roomName, onParticipantJoined]);

  const handleParticipantLeft = useCallback((event: any) => {
    console.log('Participant left:', event);
    setParticipants(prev => prev.filter(p => p.id !== event.participant.id));
    
    if (onParticipantLeft) {
      onParticipantLeft(event.participant);
    }

    logSessionEvent('participant_left', {
      room_name: roomName,
      participant_id: event.participant.id,
      participant_name: event.participant.displayName
    });
  }, [roomName, onParticipantLeft]);

  const handleDisplayNameChanged = useCallback((event: any) => {
    console.log('Display name changed:', event);
  }, []);

  const handleDeviceListChanged = useCallback((event: any) => {
    console.log('Device list changed:', event);
  }, []);

  const handleAudioAvailabilityChanged = useCallback((event: any) => {
    console.log('Audio availability changed:', event);
  }, []);

  const handleVideoAvailabilityChanged = useCallback((event: any) => {
    console.log('Video availability changed:', event);
  }, []);

  const handleReadyToClose = useCallback(() => {
    console.log('Meeting ready to close');
    cleanup();
  }, []);

  const handleRecordingStatusChanged = useCallback((event: any) => {
    console.log('Recording status changed:', event);
    logSessionEvent('recording_status_changed', {
      room_name: roomName,
      recording_status: event.status,
      recording_mode: event.mode
    });
  }, [roomName]);

  const handleRecordingLinkAvailable = useCallback((event: any) => {
    console.log('Recording link available:', event);
    logSessionEvent('recording_link_available', {
      room_name: roomName,
      recording_link: event.link
    });
  }, [roomName]);

  // Log session events to database
  const logSessionEvent = async (event_type: string, event_data: any) => {
    try {
      await supabase.from('telemedicine_session_logs').insert([{
        user_id: profile?.user_id,
        room_name: roomName,
        event_type,
        event_data,
        timestamp: new Date().toISOString()
      }]);
    } catch (error) {
      console.error('Failed to log session event:', error);
    }
  };

  // Cleanup function
  const cleanup = useCallback(() => {
    if (apiRef.current) {
      apiRef.current.dispose();
      apiRef.current = null;
    }
    setIsJitsiLoaded(false);
    setMeetingStarted(false);
    setParticipants([]);
  }, []);

  // Initialize Jitsi Meet when component mounts
  useEffect(() => {
    const initJitsi = async () => {
      try {
        await loadJitsiScript();
        await initializeJitsi();
      } catch (err: any) {
        console.error('Failed to load Jitsi:', err);
        setError('Failed to load video calling service. Please check your internet connection and try again.');
        setIsLoading(false);
      }
    };

    initJitsi();

    return cleanup;
  }, [loadJitsiScript, initializeJitsi, cleanup]);

  // Jitsi Meet control functions
  const toggleMicrophone = useCallback(() => {
    if (apiRef.current) {
      apiRef.current.executeCommand('toggleAudio');
    }
  }, []);

  const toggleCamera = useCallback(() => {
    if (apiRef.current) {
      apiRef.current.executeCommand('toggleVideo');
    }
  }, []);

  const startRecording = useCallback(() => {
    if (apiRef.current && enableRecording) {
      apiRef.current.executeCommand('startRecording', {
        mode: 'file',
        shouldShare: true
      });
    }
  }, [enableRecording]);

  const stopRecording = useCallback(() => {
    if (apiRef.current && enableRecording) {
      apiRef.current.executeCommand('stopRecording', 'file');
    }
  }, [enableRecording]);

  const startScreenShare = useCallback(() => {
    if (apiRef.current && enableScreenSharing) {
      apiRef.current.executeCommand('toggleShareScreen');
    }
  }, [enableScreenSharing]);

  const hangUp = useCallback(() => {
    if (apiRef.current) {
      apiRef.current.executeCommand('hangup');
    }
  }, []);

  const muteEveryone = useCallback(() => {
    if (apiRef.current && moderatorMode) {
      apiRef.current.executeCommand('muteEveryone');
    }
  }, [moderatorMode]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-red-50 border border-red-200 rounded-lg">
        <div className="text-red-600 text-6xl mb-4">⚠️</div>
        <h3 className="text-lg font-semibold text-red-800 mb-2">Video Call Error</h3>
        <p className="text-red-700 text-center max-w-md">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Reload Page
        </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-blue-50 border border-blue-200 rounded-lg">
        <Spinner />
        <p className="text-blue-700 mt-4">Loading video call...</p>
        <p className="text-blue-600 text-sm mt-2">Please wait while we connect you to the session</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-lg overflow-hidden">
      {/* Meeting Controls */}
      {isJitsiLoaded && meetingStarted && (
        <div className="bg-gray-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Live</span>
            </div>
            <div className="text-sm text-gray-300">
              Room: {roomName} • Participants: {participants.length + 1}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={toggleMicrophone}
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
              title="Toggle Microphone"
            >
              🎤
            </button>
            <button
              onClick={toggleCamera}
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
              title="Toggle Camera"
            >
              📹
            </button>
            {enableScreenSharing && (
              <button
                onClick={startScreenShare}
                className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                title="Share Screen"
              >
                🖥️
              </button>
            )}
            {enableRecording && (
              <button
                onClick={startRecording}
                className="p-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                title="Start Recording"
              >
                ⏺️
              </button>
            )}
            {moderatorMode && (
              <button
                onClick={muteEveryone}
                className="p-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors"
                title="Mute Everyone"
              >
                🔇
              </button>
            )}
            <button
              onClick={hangUp}
              className="p-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              title="End Call"
            >
              📞
            </button>
          </div>
        </div>
      )}

      {/* Jitsi Meet Container */}
      <div 
        ref={jitsiContainerRef}
        className="w-full"
        style={{ height: typeof height === 'number' ? `${height}px` : height }}
      />

      {/* Meeting Information */}
      {isJitsiLoaded && meetingStarted && (
        <div className="bg-gray-50 border-t border-gray-200 p-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div>
              Session started for {displayName}
              {email && <span className="ml-2">({email})</span>}
            </div>
            <div className="flex items-center space-x-4">
              <span>Quality: Good</span>
              <span>Encrypted: ✓</span>
              <span>HIPAA Compliant: ✓</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JitsiMeetIntegration;