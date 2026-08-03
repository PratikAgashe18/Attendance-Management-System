/*
import { startRegistration, startAuthentication } from '@simplewebauthn/browser';
import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

export const registerBiometric = async () => {
  try {
    const token = localStorage.getItem('attendease_token');
    
    // 1. Get registration options from the server
    const optionsRes = await axios.get(`${API_BASE_URL}/auth/biometric/register-options`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    // 2. Start the registration process in the browser
    const regResp = await startRegistration(optionsRes.data);
    
    // 3. Verify the registration response on the server
    const verifyRes = await axios.post(`${API_BASE_URL}/auth/biometric/verify-registration`, regResp, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    return verifyRes.data;
  } catch (error) {
    console.error('Biometric registration error:', error);
    throw error;
  }
};

export const authenticateBiometric = async () => {
  try {
    const token = localStorage.getItem('attendease_token');
    
    // 1. Get authentication options from the server
    const optionsRes = await axios.get(`${API_BASE_URL}/auth/biometric/auth-options`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    // 2. Start the authentication process in the browser
    const authResp = await startAuthentication(optionsRes.data);
    
    // 3. Verify the authentication response on the server
    const verifyRes = await axios.post(`${API_BASE_URL}/auth/biometric/verify-authentication`, authResp, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    return verifyRes.data;
  } catch (error) {
    console.error('Biometric authentication error:', error);
    throw error;
  }
};
*/

export const registerBiometric = async () => {
  throw new Error("Biometric features are disabled.");
};

export const authenticateBiometric = async () => {
  throw new Error("Biometric features are disabled.");
};

