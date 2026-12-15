import { http } from '@/utils/http';
import { baseUrlApi } from "@/api/utils";

import { BaseResult } from "@/api/types";


export interface SysJobResultsData {
    id: number; // 自增主键
    jobId: string; // 任务ID
    jobName: string; // 任务名称(关联 sys_jobs.name)
    status: string; // 执行状态
    error: string; // 错误信息
    detail: string; // 完成情况详情(定时任务标识+计数摘要)
    startTime: string; // 开始时间
    endTime: string; // 结束时间
    duration: number; // 执行时长(纳秒)
    retryCount: number; // 重试次数
    createdAt: string; // 记录创建时间
}

export type SysJobResultsListResult = BaseResult<{
    list: SysJobResultsData[];
    total: number;
}>;

export interface SysJobResultsListParams {
    pageNum: number;
    pageSize: number;
    id?: number; // 自增主键
    jobId?: string; // 任务ID
    jobIds?: string[]; // 任务ID多选(IN查询,序列化为重复 query 参数;任务ID为字符串)
    status?: string; // 执行状态
    error?: string; // 错误信息
    startTime?: string; // 开始时间
    endTime?: string; // 结束时间
    duration?: number; // 执行时长(纳秒)
    retryCount?: number; // 重试次数
    createdAt?: string; // 记录创建时间
}


export type SysJobResultsResult = BaseResult<SysJobResultsData>;

export const getSysJobResultsList = (params: SysJobResultsListParams) => {
    return http.request<SysJobResultsListResult>("get", baseUrlApi("sysJobResults/list"), { params });
};

export const deleteSysJobResults = (id: number) => {
    return http.request<BaseResult>("delete", baseUrlApi(`sysJobResults/delete`), { data: { id } });
};