import { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

const CaptchaContext = createContext();

export const CaptchaProvider = ({ children }) => {
  const [captchaData, setCaptchaData] = useState(null);
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);

  const fetchCaptcha = useCallback(async (force = false) => {
    // If we are already loading, don't start another one
    if (isCaptchaLoading) return;

    // If we already have data and it's not a forced refresh, don't fetch again
    if (captchaData && !force) return captchaData;

    setIsCaptchaLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/captcha`);
      const newData = {
        svg: response.data.svg,
        token: response.data.captchaToken,
        timestamp: Date.now()
      };
      setCaptchaData(newData);
      return newData;
    } catch (error) {
      console.error('Error fetching captcha:', error);
      return null;
    } finally {
      setIsCaptchaLoading(false);
    }
  }, [captchaData, isCaptchaLoading]);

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
