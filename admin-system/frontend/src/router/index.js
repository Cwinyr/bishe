import { createRouter, createWebHashHistory } from "vue-router";
import { isLoggedIn } from "@/utils/auth";

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: "/login",
      component: () => import("@/views/Login.vue"),
      meta: { public: true },
    },
    {
      path: "/",
      component: () => import("@/views/Layout.vue"),
      redirect: "/dashboard",
      children: [
        {
          path: "dashboard",
          component: () => import("@/views/Dashboard.vue"),
          meta: { title: "系统概览" },
        },
        {
          path: "pipeline/nodes",
          component: () => import("@/views/pipeline/NodeList.vue"),
          meta: { title: "管网节点" },
        },
        {
          path: "pipeline/conduits",
          component: () => import("@/views/pipeline/ConduitList.vue"),
          meta: { title: "管网管段" },
        },
        {
          path: "simulations",
          component: () => import("@/views/simulation/RecordList.vue"),
          meta: { title: "模拟记录" },
        },
        {
          path: "users",
          component: () => import("@/views/user/UserList.vue"),
          meta: { title: "用户管理" },
        },
        {
          path: "agent",
          component: () => import("@/views/AgentChat.vue"),
          meta: { title: "智能助手" },
        },
      ],
    },
  ],
});

router.beforeEach((to, from, next) => {
  if (to.meta.public) {
    next();
  } else if (!isLoggedIn()) {
    next("/login");
  } else {
    next();
  }
});

export default router;
