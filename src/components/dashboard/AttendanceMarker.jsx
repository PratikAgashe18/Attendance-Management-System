import React, { useState, useRef, useEffect } from 'react';
import { Camera, QrCode, Hash, MapPin, Loader2, CheckCircle2, XCircle, ShieldCheck, Calendar, RefreshCw, BookOpen, DoorClosed, Fingerprint } from 'lucide-react';
// import * as faceapi from 'face-api.js';
import { Html5Qrcode } from "html5-qrcode";
import axios from 'axios';
import { API_BASE_URL, GOOGLE_MAPS_API_KEY } from '../../config/apiConfig';
// import { authenticateBiometric } from '../../utils/biometricUtils';
import { useJsApiLoader, GoogleMap, Marker } from '@react-google-maps/api';

const GOOGLE_MAPS_LIBRARIES = ['places'];
const MAP_CONTAINER_STYLE = {
  width: '100%',
  height: '150px',
  borderRadius: '16px'
};

const AttendanceMarker = ({ subjects, timetable, fetchDashboardData }) => {
  const [method, setMethod] = useState(null); // 'face', 'qr', 'code'
  const [selectedSubject, setSelectedSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(null); // 'success', 'error'
  const [location, setLocation] = useState(null);
  const [liveAddress, setLiveAddress] = useState('Fetching address...');
  const [isManualLocation, setIsManualLocation] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [dist, setDist] = useState(null);
  
  // const videoRef = useRef();
  // const canvasRef = useRef();
  // const [modelsLoaded, setModelsLoaded] = useState(false);
  const [uniqueCode, setUniqueCode] = useState('');
  const [classroomNumber, setClassroomNumber] = useState('');
  const [qrFacingMode, setQrFacingMode] = useState('environment'); // 'user' or 'environment'
  const [zoom, setZoom] = useState(1);
  const [zoomCapabilities, setZoomCapabilities] = useState(null);
  const qrScannerRef = useRef(null);

  const [activeSession, setActiveSession] = useState(null);
  const [hasShownWifiToast, setHasShownWifiToast] = useState(false);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: GOOGLE_MAPS_LIBRARIES,
  });

  useEffect(() => {
    // loadModels();
    const watchId = startWatchingLocation();
    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  useEffect(() => {
    let interval;
    if (selectedSubject) {
      fetchActiveSession();
      interval = setInterval(fetchActiveSession, 4000);
    } else {
      setActiveSession(null);
      setClassroomNumber('');
    }
    return () => clearInterval(interval);
  }, [selectedSubject]);

  useEffect(() => {
    setHasShownWifiToast(false);
    setStatus(null);
    setMessage('');
  }, [selectedSubject]);

  useEffect(() => {
    const isWifiMethod = activeSession?.method_used === 'wifi_ap' || activeSession?.method_used === 'wifi_auto' || activeSession?.attendance_method === 'wifi_auto';
    if (activeSession?.attendance_status === 'present' && isWifiMethod && !hasShownWifiToast) {
      setHasShownWifiToast(true);
      setStatus('success');
      setMessage("✅ Auto-marked present via College Wi-Fi");
      fetchDashboardData();
    }
  }, [activeSession, hasShownWifiToast]);

  const fetchActiveSession = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/attendance/active-session/${selectedSubject}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('attendease_token')}` }
      });
      setActiveSession(response.data);
      if (response.data.classroom_number) {
        setClassroomNumber(response.data.classroom_number);
      }
    } catch (error) {
      console.log("No active session found for subject");
      setActiveSession(null);
    }
  };

  const startWatchingLocation = () => {
    if (navigator.geolocation) {
      return navigator.geolocation.watchPosition(
        (pos) => {
          const newLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setLocation(newLoc);
          fetchAddress(newLoc.lat, newLoc.lng);
        },
        (err) => setMessage("⚠️ Please enable location services to mark attendance."),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
  };

  const fetchAddress = async (lat, lng) => {
    if (isLoaded && window.google && window.google.maps && window.google.maps.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          setLiveAddress(results[0].formatted_address);
        } else {
          setLiveAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)} (GPS Tracked)`);
        }
      });
    } else {
      setLiveAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)} (GPS Tracked)`);
    }
  };


  /*
  const loadModels = async () => {
    const MODEL_URL = '/models';
    try {
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      setModelsLoaded(true);
    } catch (e) { console.error("Face models load failed", e); }
  };
  */

  /*
  const handleFaceMark = async () => {
    if (!selectedSubject) return alert("Select a subject");
    if (!classroomNumber) return alert("Enter classroom number");
    if (!location) return alert("Location is required");
    
    setMethod('face');
    setMessage("Initializing AI camera...");
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (e) { setMessage("Camera access denied."); }
  };

  const handleVideoOnPlay = async () => {
    const detectionInterval = setInterval(async () => {
      if (!videoRef.current || !canvasRef.current) return clearInterval(detectionInterval);
      
      const detection = await faceapi.detectSingleFace(videoRef.current, new faceapi.SsdMobilenetv1Options())
                                      .withFaceLandmarks()
                                      .withFaceDescriptor();

      if (!videoRef.current) return clearInterval(detectionInterval);
      const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
      faceapi.matchDimensions(canvasRef.current, displaySize);

      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, displaySize.width, displaySize.height);
        
        if (detection) {
          const resizedDetections = faceapi.resizeResults(detection, displaySize);
          const { box } = resizedDetections.detection;
          new faceapi.draw.DrawBox(box, { 
            label: 'Face Verified', 
            boxColor: '#10b981', // emerald-500
            lineWidth: 2 
          }).draw(canvasRef.current);
        }
      }
      if (detection) {
        clearInterval(detectionInterval);
        setMessage("Face detected. Verifying identity...");
        submitAttendance('face', { faceDescriptor: Array.from(detection.descriptor) });
        stopCamera();
      } else {
        setMessage("Position your face clearly... 📷");
      }
    }, 600); // Throttled to 600ms to eliminate lag on mobile/older PCs
  };
  */

  useEffect(() => {
    let html5QrCode;
    let isMounted = true;

    if (method === 'qr') {
      const startScanner = async () => {
        try {
          // Small delay to ensure previous instance (if any) has stopped its async DOM cleanup
          await new Promise(r => setTimeout(r, 100));
          if (!isMounted) return;

          const container = document.getElementById("reader");
          if (!container) return;

          html5QrCode = new Html5Qrcode("reader");
          qrScannerRef.current = html5QrCode;
          
          const config = { 
            fps: 10, 
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
              const qrboxSize = Math.floor(minEdge * 0.7);
              return { width: qrboxSize, height: qrboxSize };
            },
            aspectRatio: 1.0
          };
          
          await html5QrCode.start(
            { facingMode: qrFacingMode }, 
            config, 
            (decodedText) => {
              if (html5QrCode && html5QrCode.isScanning) {
                html5QrCode.stop().then(() => {
                  if (isMounted) submitAttendance('qr', { qr_token: decodedText });
                }).catch(() => {});
              }
            }
          );

          if (isMounted) {
            try {
              const capabilities = html5QrCode.getRunningTrackCapabilities();
              if (capabilities && capabilities.zoom) {
                setZoomCapabilities({
                  min: capabilities.zoom.min || 1,
                  max: capabilities.zoom.max || 1,
                  step: capabilities.zoom.step || 0.1
                });
                setZoom(capabilities.zoom.min || 1);
              } else {
                setZoomCapabilities(null);
              }
            } catch (capErr) {
              console.warn("Unable to query camera capabilities", capErr);
              setZoomCapabilities(null);
            }
          }
        } catch (err) {
          if (isMounted) {
            console.error("QR Start Error", err);
            setMessage("Unable to start camera for QR scanning.");
          }
        }
      };

      startScanner();
    }

    return () => {
      isMounted = false;
      setZoomCapabilities(null);
      setZoom(1);
      qrScannerRef.current = null;
      if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().catch(err => {
          // Suppress the NotFoundError/removeChild error as it's a common race condition 
          // between React's DOM management and the scanner's own cleanup.
          if (!err.toString().includes("removeChild") && !err.toString().includes("NotFound")) {
            console.error("QR Stop Error", err);
          }
        });
      }
    };
  }, [method, qrFacingMode]);

  const startQRScanner = () => {
    if (!selectedSubject) return alert("Select a subject");
    if (!classroomNumber) return alert("Enter classroom number");
    setMethod('qr');
    setMessage("Starting QR Scanner...");
  };

  const handleZoomChange = async (e) => {
    const val = parseFloat(e.target.value);
    setZoom(val);
    if (qrScannerRef.current && qrScannerRef.current.isScanning) {
      try {
        await qrScannerRef.current.applyVideoConstraints({
          advanced: [{ zoom: val }]
        });
      } catch (err) {
        console.error("Failed to apply zoom constraint:", err);
      }
    }
  };

  /*
  const handleCodeSubmit = (e) => {
    e.preventDefault();
    if (!selectedSubject) return alert("Select a subject");
    if (!classroomNumber) return alert("Enter classroom number");
    submitAttendance('code', { unique_code: uniqueCode });
  };

  const handleBiometricMark = async () => {
    if (!selectedSubject) return alert("Select a subject");
    if (!classroomNumber) return alert("Enter classroom number");
    if (!location) return alert("Location is required");

    setMethod('biometric');
    setMessage("Initializing Biometric Scanner...");
    setLoading(true);

    try {
      const result = await authenticateBiometric();
      if (result.success) {
        setMessage("Biometric Verified! Marking attendance...");
        submitAttendance('biometric', { biometric_verified: true });
      } else {
        setStatus('error');
        setMessage("Biometric verification failed.");
        setLoading(false);
      }
    } catch (error) {
      console.error(error);
      setStatus('error');
      setMessage(error.message || "Biometric authentication failed or cancelled.");
      setLoading(false);
    }
  };
  */

  const submitAttendance = async (m, extraData) => {
    setLoading(true);
    setStatus(null);
    const token = localStorage.getItem('attendease_token');
    if (!token) {
      setStatus('error');
      setMessage("You are not logged in. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`${API_BASE_URL}/attendance/mark` , {
        subject_id: selectedSubject,
        method: m,
        student_lat: location.lat,
        student_long: location.lng,
        classroom_number: classroomNumber,
        ...extraData
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStatus('success');
      setMessage(response.data.message);
      setDist(response.data.distance);
      fetchDashboardData();
    } catch (error) {
      setStatus('error');
      setMessage(error.response?.data?.message || "Attendance Failed");
      setDist(error.response?.data?.distance);
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = () => {
    // Face ID camera stop logic commented out
    /*
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    */
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-4">
      <div className="text-center">
         <h2 className="text-3xl font-black text-slate-800 dark:text-white mb-2 transition-colors">Mark Your Presence</h2>
         <p className="text-slate-500 dark:text-slate-200 text-sm transition-colors">Choose a secure method to mark your attendance today.</p>
      </div>

      <div className="bg-white dark:bg-slate-500 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-sm max-w-md mx-auto w-full transition-colors">
         <div className="flex items-center gap-2 mb-2">
            <BookOpen className="w-4 h-4 text-brand-500" />
            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-200 uppercase tracking-widest block transition-colors">Choose Subject</label>
         </div>
         <select 
           value={selectedSubject}
           onChange={(e) => setSelectedSubject(e.target.value)}
           className="w-full bg-slate-50 dark:bg-slate-600 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-bold text-slate-700 dark:text-white transition-colors"
         >
            <option value="">-- Select Today's Class --</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.subject_code} - {s.subject_name}</option>)}
         </select>
      </div>
            {activeSession && (activeSession.method_used === 'wifi_ap' || activeSession.method_used === 'wifi_auto') ? (
        <div className="max-w-md mx-auto w-full space-y-6">
          {(activeSession.attendance_status === 'present' || status === 'success') ? (
            <div className="bg-emerald-500 text-white p-8 rounded-[40px] border border-transparent shadow-xl text-center space-y-4 animate-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto animate-pulse">
                <CheckCircle2 className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-xl font-black uppercase tracking-wider">Attendance Secured</h3>
              <p className="text-xs font-bold text-emerald-100 italic leading-relaxed">
                ✅ Auto-marked present via College Wi-Fi
              </p>
              <div className="text-[10px] font-black uppercase tracking-widest bg-black/10 py-3 rounded-2xl border border-white/5 space-y-1">
                <p>AP Mapped: {activeSession.ap_name}</p>
                <p>Status: Verified Connection</p>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-white/10 shadow-xl space-y-6 transition-colors">
              {/* Radar scanner visualizer */}
              <div className="text-center space-y-4">
                <div className="relative w-32 h-32 flex items-center justify-center mx-auto">
                  <div className="absolute inset-0 rounded-full bg-brand-500/10 animate-ping"></div>
                  <div className="absolute inset-4 rounded-full bg-brand-500/20 animate-pulse"></div>
                  <div className="w-20 h-20 bg-brand-500 text-white rounded-full flex items-center justify-center shadow-xl relative z-10">
                    <RefreshCw className="w-10 h-10 animate-spin" />
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest transition-colors">📡 WI-FI AUTO-MARKING ACTIVE</h3>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest mt-1">Room: {activeSession.classroom_number} ({activeSession.ap_name})</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-300 font-bold italic leading-relaxed max-w-xs mx-auto mt-2">
                    Scanning for your registered device MAC. Connect to college network to be marked present.
                  </p>
                </div>
              </div>

              {message && (
                <div className={`p-4 rounded-2xl text-xs font-bold text-center ${status === 'error' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-brand-50 text-brand-600 border border-brand-100'}`}>
                  {message}
                </div>
              )}

              {method === null ? (
                <div className="space-y-4 border-t border-slate-100 dark:border-white/5 pt-6">
                  <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Verification Fallbacks</h4>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <button 
                      onClick={() => submitAttendance('gps', {})}
                      disabled={loading || !location}
                      className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-white/10 hover:border-brand-500 flex flex-col items-center gap-2 transition-all disabled:opacity-50"
                    >
                      <MapPin className="w-5 h-5 text-brand-500" />
                      <span className="text-[8px] font-black uppercase tracking-wider text-slate-600 dark:text-white">GPS</span>
                    </button>

                    <button 
                      onClick={() => setMethod('qr')}
                      className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-white/10 hover:border-violet-500 flex flex-col items-center gap-2 transition-all"
                    >
                      <QrCode className="w-5 h-5 text-violet-500" />
                      <span className="text-[8px] font-black uppercase tracking-wider text-slate-600 dark:text-white">Scan QR</span>
                    </button>

                    <button 
                      onClick={() => setMethod('code')}
                      className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-white/10 hover:border-emerald-500 flex flex-col items-center gap-2 transition-all"
                    >
                      <Hash className="w-5 h-5 text-emerald-500" />
                      <span className="text-[8px] font-black uppercase tracking-wider text-slate-600 dark:text-white">Code</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-3xl overflow-hidden bg-slate-900 aspect-square flex items-center justify-center border-4 border-slate-800 shadow-2xl">
                  {method === 'qr' && (
                    <>
                      <div id="reader" className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full [&_video]:scale-110"></div>
                      <button 
                        onClick={() => { setMethod(null); setStatus(null); stopCamera(); }}
                        className="absolute top-4 right-4 bg-black/60 text-white px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest z-10"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {method === 'code' && (
                    <form onSubmit={(e) => { e.preventDefault(); submitAttendance('code', { code: uniqueCode }); }} className="w-full px-8 text-center space-y-4">
                      <input 
                        type="text" 
                        maxLength="6"
                        placeholder="6-DIGIT CODE"
                        className="w-full bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-4 text-center text-white text-2xl font-black tracking-[1em] outline-none focus:border-brand-500 transition-all placeholder:text-white/20 placeholder:tracking-normal placeholder:text-xs"
                        value={uniqueCode}
                        onChange={(e) => setUniqueCode(e.target.value.toUpperCase())}
                      />
                      <div className="flex gap-2">
                        <button 
                          type="button" 
                          onClick={() => setMethod(null)}
                          className="flex-1 py-3 bg-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-white/20"
                        >
                          Cancel
                        </button>
                        <button 
                          type="submit"
                          disabled={loading}
                          className="flex-1 py-3 bg-brand-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-brand-600"
                        >
                          {loading ? 'Verifying...' : 'Submit'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-slate-500 p-6 rounded-3xl border border-slate-200 dark:border-white/10 shadow-sm max-w-md mx-auto w-full transition-colors">
             <div className="flex items-center gap-2 mb-2">
                <DoorClosed className="w-4 h-4 text-brand-500" />
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-200 uppercase tracking-widest block transition-colors">Classroom Number</label>
             </div>
             <input 
               type="text"
               placeholder="e.g. 101, Lab A, etc."
               value={classroomNumber}
               onChange={(e) => setClassroomNumber(e.target.value)}
               className="w-full bg-slate-50 dark:bg-slate-600 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-brand-500 outline-none font-bold text-slate-700 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-400 transition-colors"
             />
          </div>

          {!method ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {/* 
               <button 
                 onClick={handleFaceMark}
                 className="bg-white dark:bg-slate-500 p-8 rounded-3xl border-2 border-slate-100 dark:border-white/10 hover:border-brand-500 hover:shadow-xl transition-all group group flex flex-col items-center gap-4 transition-colors"
               >
                  <div className="w-16 h-16 bg-brand-50 dark:bg-brand-500/10 text-brand-500 rounded-2xl flex items-center justify-center group-hover:bg-brand-500 group-hover:text-white transition-all">
                     <Camera className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700 dark:text-white transition-colors">Face ID</span>
               </button>
               */}
               <button 
                 onClick={startQRScanner}
                 className="bg-white dark:bg-slate-500 p-8 rounded-3xl border-2 border-slate-100 dark:border-white/10 hover:border-violet-500 hover:shadow-xl transition-all group group flex flex-col items-center gap-4 transition-colors"
               >
                  <div className="w-16 h-16 bg-violet-50 dark:bg-violet-500/10 text-violet-500 rounded-2xl flex items-center justify-center group-hover:bg-violet-500 group-hover:text-white transition-all">
                     <QrCode className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700 dark:text-white transition-colors">Scan QR</span>
               </button>
               {/* 
               <button 
                 onClick={() => setMethod('code')}
                 className="bg-white dark:bg-slate-500 p-8 rounded-3xl border-2 border-slate-100 dark:border-white/10 hover:border-emerald-500 hover:shadow-xl transition-all group group flex flex-col items-center gap-4 transition-colors"
               >
                  <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500 rounded-2xl flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-all">
                     <Hash className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700 dark:text-white transition-colors">6-Digit Code</span>
               </button>
               <button 
                 onClick={handleBiometricMark}
                 className="bg-white dark:bg-slate-500 p-8 rounded-3xl border-2 border-slate-100 dark:border-white/10 hover:border-indigo-500 hover:shadow-xl transition-all group group flex flex-col items-center gap-4 transition-colors"
               >
                  <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-all">
                     <Fingerprint className="w-8 h-8" />
                  </div>
                  <span className="font-bold text-slate-700 dark:text-white transition-colors">Biometric</span>
               </button>
               */}
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-500 p-8 rounded-3xl border border-slate-200 dark:border-white/10 shadow-xl animate-in zoom-in-95 duration-300 transition-colors">
               <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-3">
                     <div className="w-10 h-10 bg-slate-100 dark:bg-slate-600 rounded-xl flex items-center justify-center transition-colors">
                        {method === 'face' ? <Camera className="w-5 h-5" /> : method === 'qr' ? <QrCode className="w-5 h-5" /> : method === 'biometric' ? <Fingerprint className="w-5 h-5" /> : <Hash className="w-5 h-5" />}
                     </div>
                     <h3 className="font-bold text-slate-800 dark:text-white uppercase tracking-wider transition-colors">{method} Verification</h3>
                  </div>
                  <div className="flex items-center gap-4">
                    {method === 'qr' && !status && !loading && (
                      <button 
                        onClick={() => setQrFacingMode(prev => prev === 'user' ? 'environment' : 'user')}
                        className="flex items-center gap-1 text-xs font-bold text-violet-500 hover:text-violet-700 bg-violet-50 px-3 py-1.5 rounded-lg transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Switch Camera
                      </button>
                    )}
                    <button onClick={() => { setMethod(null); setStatus(null); stopCamera(); }} className="text-xs font-bold text-slate-400 dark:text-slate-300 hover:text-slate-600 dark:hover:text-white transition-colors">Change Method</button>
                  </div>
               </div>

               <div className="space-y-6">

                  <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-square flex items-center justify-center border-4 border-slate-800 shadow-2xl">
                     {/* 
                     {method === 'face' && (
                       <>
                        <video 
                          ref={videoRef} 
                          onPlay={handleVideoOnPlay} 
                          className="w-full h-full object-cover transform scale-x-[-1]" 
                          muted 
                        />
                        <canvas 
                          ref={canvasRef} 
                          className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1]" 
                        />
                       </>
                     )}
                     */}
                      {method === 'qr' && (
                        <>
                          <div id="reader" className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full [&_video]:scale-110"></div>
                          {zoomCapabilities && (
                            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/70 backdrop-blur-md px-4 py-2.5 rounded-full flex items-center gap-3 z-10 w-[80%] max-w-[280px] shadow-lg border border-white/10">
                              <span className="text-white text-[10px] font-black uppercase tracking-wider select-none">Zoom</span>
                              <input 
                                type="range"
                                min={zoomCapabilities.min}
                                max={zoomCapabilities.max}
                                step={zoomCapabilities.step}
                                value={zoom}
                                onChange={handleZoomChange}
                                className="flex-1 accent-brand-500 h-1 rounded-lg cursor-pointer bg-slate-700 outline-none"
                              />
                              <span className="text-white text-[10px] font-bold font-mono min-w-[32px] text-right select-none">{zoom.toFixed(1)}x</span>
                            </div>
                          )}
                        </>
                      )}
                     {/* 
                     {method === 'code' && (
                       <form onSubmit={handleCodeSubmit} className="w-full px-12 text-center">
                          <input 
                            type="text" 
                            maxLength="6"
                            placeholder="ENTER 6-DIGIT CODE"
                            className="w-full bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-4 text-center text-white text-3xl font-black tracking-[1em] outline-none focus:border-brand-500 transition-all placeholder:text-white/20 placeholder:tracking-normal placeholder:text-sm"
                            value={uniqueCode}
                            onChange={(e) => setUniqueCode(e.target.value.toUpperCase())}
                          />
                          <button 
                            disabled={loading}
                            className="mt-6 w-full py-4 bg-brand-500 text-white rounded-xl font-bold shadow-lg shadow-brand-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          >
                            {loading ? 'Submitting...' : 'Submit Code'}
                          </button>
                       </form>
                     )}
                     {method === 'biometric' && !status && !loading && (
                        <div className="flex flex-col items-center justify-center text-white p-8 text-center animate-pulse">
                            <Fingerprint className="w-24 h-24 mb-6 text-brand-500" />
                            <h4 className="text-xl font-bold mb-2">Biometric Scan Required</h4>
                            <p className="text-sm opacity-70">Please follow your browser's biometric prompt to continue.</p>
                            <button 
                              onClick={handleBiometricMark}
                              className="mt-8 px-8 py-3 bg-brand-500 rounded-xl font-bold"
                            >
                              Retry Scan
                            </button>
                        </div>
                     )}
                     */}
                     
                     {loading && (
                       <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white p-6 text-center">
                          <Loader2 className="w-12 h-12 animate-spin text-brand-500 mb-4" />
                          <p className="font-bold italic">"{message}"</p>
                       </div>
                     )}

                     {status && (
                        <div className={`absolute inset-0 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500 ${status === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                           {status === 'success' ? <CheckCircle2 className="w-20 h-20 text-white mb-4" /> : <XCircle className="w-20 h-20 text-white mb-4" />}
                           <h4 className="text-2xl font-black text-white mb-2">{status === 'success' ? 'Presence Secure!' : 'Attendance Failed'}</h4>
                           <p className="text-white/80 font-medium mb-6">{message}</p>
                           {dist !== undefined && (
                             <div className="flex items-center gap-2 px-4 py-2 bg-black/20 rounded-xl text-white text-xs font-bold mb-8">
                                <MapPin className="w-4 h-4" /> Distance: {dist} meters
                             </div>
                           )}
                           <button 
                             onClick={() => { setMethod(null); setStatus(null); setClassroomNumber(''); }}
                             className="px-8 py-3 bg-white rounded-xl font-black text-slate-800 shadow-xl"
                           >
                              Close Dashboard
                           </button>
                        </div>
                     )}
                  </div>
               </div>
            </div>
          )}
        </>
      )}

              <div className="flex flex-col gap-4 p-4 bg-slate-50 dark:bg-slate-600 rounded-2xl border border-slate-100 dark:border-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${location ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-300 uppercase tracking-widest block transition-colors">Location Status</span>
                    <span className="text-xs font-bold text-slate-700 dark:text-white transition-colors uppercase">
                      {isManualLocation ? 'Manual Entry Mode' : (location ? 'Live tracking...' : 'Waiting for GPS...')}
                    </span>
                    {loadError && <p className="text-[9px] text-red-500 font-bold mt-1">⚠️ Google Maps failed to load. Check API Key & Permissions.</p>}
                    {location && !isManualLocation && !loadError && (
                       <p className="text-[9px] text-slate-400 dark:text-slate-300 mt-1 line-clamp-1 italic">{liveAddress}</p>
                    )}
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsManualLocation(!isManualLocation)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-white/10 rounded-lg text-[9px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 hover:bg-brand-500 hover:text-white transition-all shadow-sm"
                  >
                    {isManualLocation ? 'Use Live GPS' : 'Manual Edit'}
                  </button>
                  {location && !isManualLocation && (
                    <button 
                      type="button"
                      onClick={() => setShowMap(!showMap)}
                      className="px-3 py-1.5 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 rounded-lg text-[9px] font-black uppercase tracking-widest text-brand-600 dark:text-brand-400 hover:bg-brand-500 hover:text-white transition-all shadow-sm"
                    >
                      {showMap ? 'Hide Map' : 'Show Map'}
                    </button>
                  )}
                </div>

                {showMap && location && (
                  <div className="animate-in zoom-in-95 duration-300">
                    <iframe
                      width="100%"
                      height="150"
                      frameBorder="0"
                      scrolling="no"
                      marginHeight="0"
                      marginWidth="0"
                      src={`https://maps.google.com/maps?q=${location.lat},${location.lng}&z=15&output=embed`}
                      className="rounded-2xl border border-slate-200 dark:border-white/10"
                    ></iframe>
                  </div>
                )}

                {isManualLocation && (
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200/50 dark:border-white/5 animate-in slide-in-from-top-2 duration-300">
                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-400 dark:text-slate-300 uppercase tracking-widest px-1">Latitude</label>
                      <input 
                        type="number" 
                        step="0.000001"
                        value={location?.lat || ''} 
                        onChange={(e) => setLocation({ ...location, lat: parseFloat(e.target.value) })}
                        className="w-full bg-white dark:bg-slate-500 border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-[11px] font-mono font-bold text-slate-700 dark:text-white focus:ring-1 focus:ring-brand-500 outline-none transition-colors"
                        placeholder="e.g. 18.52"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[8px] font-black text-slate-400 dark:text-slate-300 uppercase tracking-widest px-1">Longitude</label>
                      <input 
                        type="number" 
                        step="0.000001"
                        value={location?.lng || ''} 
                        onChange={(e) => setLocation({ ...location, lng: parseFloat(e.target.value) })}
                        className="w-full bg-white dark:bg-slate-500 border border-slate-200 dark:border-white/10 rounded-lg px-3 py-2 text-[11px] font-mono font-bold text-slate-700 dark:text-white focus:ring-1 focus:ring-brand-500 outline-none transition-colors"
                        placeholder="e.g. 73.85"
                      />
                    </div>
                  </div>
                )}

                {!isManualLocation && location && (
                  <div className="pt-3 border-t border-slate-200/50 dark:border-white/5 flex justify-between items-center group">
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-widest font-mono">Precision Coords</span>
                    <span className="text-[10px] font-mono text-brand-600 dark:text-brand-400 font-bold tracking-tighter">
                      {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                    </span>
                  </div>
                )}
              </div>
    </div>
  );
};

export default AttendanceMarker;
