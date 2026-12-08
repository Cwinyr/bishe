/*
 * @Description:所有静态数据
 * @Author: your name
 * @version:
 * @Date: 2023-12-18 15:25:23
 * @LastEditors: your name
 * @LastEditTime: 2023-12-26 14:31:47
 */
import {
  getCommunityOpts,
  getPeopleChartOpts,
  getDataViewer,
  getEventOpts,
} from "./echartOpts.js";
import * as echarts from "echarts";
import myThreeDPipe from "./threeDemensionPipe.js";
export const headerData = [
  {
    title: "管网节点数",
    value: 8,
    icon: "/src/assets/bigscreenAssets/icon.png",
  },
  {
    title: "已监测管段",
    value: 6,
    icon: "/src/assets/bigscreenAssets/icon2.png",
  },
  {
    title: "在线监测点",
    value: 5,
    icon: "/src/assets/bigscreenAssets/icon3.png",
  },
  {
    title: "管网长度/m",
    value: 122,
    icon: "/src/assets/bigscreenAssets/icon4.png",
  },
  {
    title: "覆盖区域数",
    value: 3,
    icon: "/src/assets/bigscreenAssets/icon5.png",
  },
  {
    title: "预警事件数",
    value: 2,
    icon: "/src/assets/bigscreenAssets/icon6.png",
  },
];

export const warningData = () => {
  const data = [];
  for (let i = 0; i < 100; i++) {
    data.push({
      告警类型: "正常",
      报警区域: "长春路",
      报警时间: "2023-03-04",
      报警内容: "null",
    });
  }
  return data;
};

export const initEchart = () => {
  const myChartPipe3D = echarts.init(document.getElementById("pipeChart3D")); // 3d饼图
  const myChartCommunity = echarts.init(
    document.getElementById("communityChart")
  ); // 社区投诉chart
  const myChartPeople = echarts.init(document.getElementById("peopleChart")); // 社区投诉chart
  const myChartDataViewer = echarts.init(document.getElementById("dataViewer")); // 数据总览chart
  const myChartEvent = echarts.init(document.getElementById("eventStatstic")); // 事件统计chart
  // mock数据 设施情况
  const dataS = [
    {
      name: "正常",
      value: 360,
      itemStyle: {
        color: "#1890FF65",
      },
    },
    {
      name: "异常",
      value: 320,
      itemStyle: {
        color: "#1EE7E765",
      },
    },
    {
      name: "预警",
      value: 332,
      itemStyle: {
        color: "#F3F62B65",
      },
    },
  ];

  // mock数据社区投诉排名
  const dataC = [
    {
      value: "180",
      name: "高压区",
    },
    {
      value: "205",
      name: "工业区",
    },
    {
      value: "900",
      name: "住宅区",
    },
    {
      value: "247",
      name: "商业区",
    },
    {
      value: "820",
      name: "郊区",
    },
  ];

  // mock数据-人口趋势
  const dataP = [
    {
      name: "2016年",
      value: 1000,
    },
    {
      name: "2017年",
      value: 1005,
    },
    {
      name: "2020年",
      value: 1015,
    },
    {
      name: "2021年",
      value: 1105,
    },
    {
      name: "2022年",
      value: 1115,
    },
    {
      name: "2023年",
      value: 1205,
    },
    {
      name: "2024年",
      value: 1225,
    },
  ];
  myThreeDPipe(myChartPipe3D, 2000, dataS, 0.6);
  const communityOpts = getCommunityOpts(dataC);
  myChartCommunity.setOption(communityOpts);
  const peopleOpts = getPeopleChartOpts(dataP);
  myChartPeople.setOption(peopleOpts);
  const dataViewer = getDataViewer();
  myChartDataViewer.setOption(dataViewer);
  const eventOpts = getEventOpts();
  myChartEvent.setOption(eventOpts);
};

export const menus = [
  {
    title: "首页",
    path: "/",
    isActive: true,
    iconName: "icon-shouye",
  },

  {
    title: "场景配置",
    path: "/scene_manage",
    isActive: false,
    iconName: "icon-shezhi",
  },

  {
    title: "功能配置",
    path: "/function",
    isActive: false,
    iconName: "icon-shezhi",
  },
  {
    title: "灾害分析",
    path: "/dianwang",
    isActive: false,
    iconName: "icon-shezhi",
  },
  {
    title: "线路分析",
    path: "/demo",
    isActive: false,
    iconName: "icon-shouye",
  },
  {
    title: "地质分析",
    path: "/demo1",
    isActive: false,
    iconName: "icon-tiaodu",
  },
  {
    title: "淹没分析",
    path: "/flood",
    isActive: false,
    iconName: "icon-tiaodu",
  },

];
