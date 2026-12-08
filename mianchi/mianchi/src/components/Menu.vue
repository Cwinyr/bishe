<!--
 * @Description: 
 * @Author: your name
 * @version: 
 * @Date: 2023-12-18 15:29:43
 * @LastEditors: your name
 * @LastEditTime: 2023-12-18 15:51:16
-->

<template>
  <ul class="menu-wrapper">
    <li v-for="item in menus" :key="item.path" class="menu-item">
      <router-link
        :to="item.path"
        class="menu-button"
        :class="{ 'active-item': $route.path === item.path }"
      >
        <i :class="['iconfont', item.iconName]"></i>
        <span class="menu-title">{{ item.title }}</span>
      </router-link>
    </li>
  </ul>
</template>

<script setup>
import { menus } from "@/staticData";
import { useRoute } from "vue-router";
const $route = useRoute();
</script>

<style scoped>
.menu-wrapper {
  display: flex;
  gap: 15px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.menu-item {
  margin: 0;
}

.menu-button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 80px;
  height: 60px;
  border-radius: 8px;
  background: rgba(0, 128, 255, 0.1);
  color: white;
  text-decoration: none;
  transition: all 0.3s;
  /* 添加以下属性 */
  pointer-events: auto !important;
  position: relative;
  z-index: 1000;
  /* 确保高于其他元素 */
}

.menu-button:hover {
  background: rgba(0, 128, 255, 0.2);
}

.active-item {
  background: rgba(0, 128, 255, 0.3);
  box-shadow: 0 0 10px rgba(0, 128, 255, 0.5);
}

.menu-title {
  margin-top: 5px;
  font-size: 12px;
}

.iconfont {
  font-size: 20px;
}
</style>

<!-- 
<template>
  <ul class="menu-wrapper">
    <li v-for="item in menus" :key="item.path" class="menu-item">
      <router-link
        :to="item.path"
        class="menu-button"
        :class="{ 'active-item': item.isActive }"
      >
        <i :class="['iconfont', item.iconName]"></i>
      </router-link>
    </li>
  </ul>
</template>

<script setup>
import { menus } from "@/staticData";
</script>

<style scoped>
.menu-wrapper {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  margin: 0;
  list-style: none;
}

.menu-item {
  margin: 0 20px;
}

.menu-button {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(
    to bottom,
    rgba(0, 128, 255, 0.38),
    rgba(0, 128, 255, 0.28)
  );
  transition: all 0.4s;
  cursor: pointer;
  color: white;
  text-decoration: none;
}

.menu-button:hover {
  background: linear-gradient(
    to bottom,
    rgba(0, 128, 255, 0.58),
    rgba(0, 128, 255, 0.58)
  );
  transform: scale(1.1);
}

.active-item {
  box-shadow: 0 0 10px rgba(0, 128, 255, 0.8);
}
</style> -->

<!-- 
<template>
  <ul id="menu-wrapper">
    <li v-for="item in menus" class="item">
      <button id="btn-toggle">
        <router-link
          :to="item.path"
          :class="[item.isActive ? 'active-item' : '']"
        >
          <i :class="['iconfont', item.iconName]"></i>
        </router-link>
      </button>
    </li>
  </ul>
</template>

<script setup>
import { menus } from "@/staticData";
</script>
<style scoped>
#menu-wrapper {
  max-width: 500px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  padding: 0;
}

.item {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-right: 10px;
}

.item > p {
  font-size: 12px;
}

#btn-toggle {
  width: 35px;
  height: 35px;
  border-radius: 50%;
  margin: 0 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #53697670;
  background: linear-gradient(
    to bottom,
    rgba(0, 128, 255, 0.377),
    rgba(0, 128, 255, 0.281)
  );
  transition: all 0.4s linear;
  pointer-events: all;
  cursor: pointer;
}

#btn-toggle:hover {
  background-color: #536976c4;
  background: linear-gradient(
    to bottom,
    rgba(0, 128, 255, 0.577),
    rgba(0, 128, 255, 0.581)
  );
}
</style> -->
