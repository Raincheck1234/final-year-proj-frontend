import axios from 'axios';
import router from '../renderer/src/router';

const request = axios.create({
  baseURL: 'http://localhost:8080/api',
  timeout: 15000
});

// 请求拦截器
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器
request.interceptors.response.use(
  response => response.data,
  error => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      localStorage.clear();
      router.push('/');
    }
    return Promise.reject(error);
  }
);

export default request;