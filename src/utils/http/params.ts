import { stringify } from "qs";

/**
 * 序列化 GET 查询参数。
 * arrayFormat: "repeat" 生成 `deptIds=1&deptIds=2` 形式，与后端 Gin 的数组绑定规则一致；
 * qs 默认的 `deptIds[0]=1&deptIds[1]=2` 无法被 Gin 识别，会导致数组筛选条件静默失效。
 * 空串/null 不下发（undefined qs 本就跳过）：下拉清除后残留的 `channelId=` 这类空参数
 * 会被后端指针字段绑成 0，反而附加 `= 0` 过滤导致查不到数据。
 */
export function serializeParams(params: Record<string, any>): string {
    return stringify(params, {
        arrayFormat: "repeat",
        filter(_prefix, value) {
            if (value === "" || value === null) return;
            return value;
        },
    });
}
