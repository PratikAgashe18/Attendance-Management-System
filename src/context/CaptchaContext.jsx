import { createContext, useContext, useState, useCallback, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

const CaptchaContext = createContext();

const generateClientCaptcha = () => {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let text = '';
  for (let i = 0; i < 5; i++) {
    text += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="40" viewBox="0 0 150 40" style="background:#f8fafc;border-radius:6px;width:100%;height:100%;">
    <path d="M10 20 Q 40 5, 75 20 T 140 20" stroke="#cbd5e1" stroke-width="2" fill="none"/>
    <path d="M10 10 Q 60 30, 140 10" stroke="#e2e8f0" stroke-width="1.5" fill="none"/>
    <text x="20" y="28" font-family="monospace" font-size="22" font-weight="900" fill="#2563eb" letter-spacing="5">${text}</text>
  </svg>`;
  const token = 'fallback:' + btoa(text.toLowerCase());
  return { svg, token };
};

export const CaptchaProvider = ({ children }) => {
  const [captchaData, setCaptchaData] = useState(null);
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);
  const inFlightRef = useRef(null);

  const fetchCaptcha = useCallback(async (force = false) => {
    // If a request is already in flight, return that same promise
    if (inFlightRef.current && !force) {
      return inFlightRef.current;
    }

    // If we already have valid data and no force refresh requested, return existing
    if (captchaData && !force) {
      return captchaData;
    }

    setIsCaptchaLoading(true);

    const promise = (async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/auth/captcha`, { timeout: 5000 });
        if (response.data && response.data.svg && response.data.captchaToken) {
          const newData = {
            svg: response.data.svg,
            token: response.data.captchaToken,
            timestamp: Date.now()
          };
          setCaptchaData(newData);
          return newData;
        } else {
          throw new Error("Invalid response format");
        }
      } catch (error) {
        console.warn('Backend captcha fetch failed/timed out, using client-side fallback:', error.message);
        const fallback = generateClientCaptcha();
        const newData = {
          svg: fallback.svg,
          token: fallback.token,
          timestamp: Date.now()
        };
        setCaptchaData(newData);
        return newData;
      } finally {
        setIsCaptchaLoading(false);
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = promise;
    return promise;
  }, [captchaData]);

  const clearCaptcha = useCallback(() => {
    setCaptchaData(null);
  }, []);

  return (
    <CaptchaContext.Provider value={{ captchaData, isCaptchaLoading, fetchCaptcha, clearCaptcha }}>
      {children}
    </CaptchaContext.Provider>
  );
};

export const useCaptcha = () => useContext(CaptchaContext);
