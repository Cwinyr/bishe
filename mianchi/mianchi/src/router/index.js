import { createRouter, createWebHashHistory } from "vue-router";
const router = createRouter({
  history: createWebHashHistory(),
  // 默认进入全场景
  routes: [
    {
      path: "/",
      component: () =>
        import(/* webpackChunkName: "HomeScene" */ "../views/HomeScene.vue"),
    },
    {
      path: "/scene_manage",
      component: () =>
        import(
          /* webpackChunkName: "SceneManage" */ "../views/SceneManage.vue"
        ),
    },
    {
      path: "/function",
      component: () =>
        import(/* webpackChunkName: "Function" */ "../views/Function.vue"),
    },
    {
      path: "/demo",
      component: () =>
        import(/* webpackChunkName: "Demo" */ "../views/demo.vue"),
    },
    {
      path: "/demo1",
      component: () =>
        import(/* webpackChunkName: "Demo1" */ "../views/demo1.vue"),
    },
    {
      path: "/demo2",
      component: () =>
          import(/* webpackChunkName: "Demo1" */ "../views/demo2.vue"),
    },
    {
      path: "/flood",
      component: () =>
          import(/* webpackChunkName: "Demo1" */ "../views/flood.vue"),
    },
    {
      path: "/dianwang",
      component: () =>
          import(/* webpackChunkName: "Demo1" */ "../views/dianwang.vue"),
    },
  ],
});

export default router;
