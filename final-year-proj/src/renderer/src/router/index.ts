import { createRouter, createWebHashHistory } from 'vue-router';
import Login from '../views/Login.vue';

const router = createRouter({
  history: createWebHashHistory(), // Electron 必须使用 Hash 模式
  routes: [
    { path: '/', component: Login },
    // 👇 新增 Register 路由
    { path: '/register', component: () => import('../views/Register.vue') },
    { path: '/dashboard', component: () => import('../views/Dashboard.vue') }
  ]
})

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token');
  
  // 👇 修改拦截逻辑：除了 '/' 和 '/register'，其他页面都必须有 token
  if (to.path !== '/' && to.path !== '/register' && !token) {
    next('/'); // 没 Token 强制去登录页
  } else {
    next();
  }
});

export default router