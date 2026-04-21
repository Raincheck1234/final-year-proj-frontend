import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import { createApp } from 'vue';
import App from './App.vue';
import router from './renderer/src/router'; // 引入路由
import './style.css';

const app = createApp(App)
app.use(router) // 使用路由
app.use(ElementPlus)
app.mount('#app')