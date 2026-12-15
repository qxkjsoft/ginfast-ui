import { watch } from "vue";
import { useRoute } from "vue-router";

/**
 * 跨页带 query 跳入的接收页统一监听入口。
 *
 * 背景:主渲染区对 keepAlive 页按 route.fullPath 做 keep-alive 缓存,组件切走不卸载,
 * 而 useRoute() 是全局单例——页面直接 watch(route.query.xxx) 时,任何带同名参数的
 * 导航(含本页自己跳出去的、跳向本页其他页签实例的)都会误触发后台实例的回调,
 * 把本页筛选写脏并白跑一次请求;回到本页时因 URL 无参数早退,污染不自愈。
 *
 * 本 hook 在 setup 时捕获本实例自己的 fullPath 作守卫(setup 执行时当前路由必为
 * 本实例地址),仅当当前 fullPath 与之一致(即本实例正显示在前台)时才回调。
 *
 * 注意:immediate 回调随 setup 同步执行,onMatch 内引用的响应式数据/方法必须先于
 * 本调用声明——调用放脚本尾部全部声明之后。
 *
 * @param key 要监听的 query 参数名
 * @param onMatch 命中回调(入参已转 string,仅非空值触发)
 */
export function useRouteQueryWatch(key: string, onMatch: (value: string) => void) {
    const route = useRoute();
    const ownFullPath = route.fullPath;
    watch(
        () => route.query[key],
        (value) => {
            if (route.fullPath !== ownFullPath || !value) return;
            onMatch(String(value));
        },
        { immediate: true }
    );
}
