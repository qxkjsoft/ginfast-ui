<template>
 <div class="snow-page">
    <div class="snow-inner">
        <a-card :loading="loading" :bordered="false">
            <a-space wrap>
                <!-- 查询表单-->
                <!-- 任务ID多选查询（下拉多选任务） -->
                <a-select v-model="searchForm.jobIds" multiple filterable allow-clear placeholder="请选择任务(可多选)"
                    :max-tag-count="1" tag-nowrap style="width: 380px;">
                    <a-option v-for="job in jobOptions" :key="job.value" :value="job.value" :label="job.label" />
                </a-select>
                <!-- 执行状态下拉选择 -->
                <a-select v-model="searchForm.status" placeholder="请选择执行状态" style="width: 240px;" allow-clear>
                    <a-option value="SUCCESS">SUCCESS</a-option>
                    <a-option value="FAILED">FAILED</a-option>
                    <a-option value="PANIC">PANIC</a-option>
                </a-select>
                <!-- 开始时间范围查询 -->
                <a-range-picker v-model="searchForm.startTimeRange" show-time format="YYYY-MM-DD HH:mm:ss"
                    style="width: 400px;" :placeholder="['开始时间', '结束时间']" />
                <a-button type="primary" @click="handleSearch">查询</a-button>
                <a-button @click="handleReset">重置</a-button>
            </a-space>

            <a-table :data="dataList" :loading="loading" :pagination="paginationConfig"
                :bordered="{ wrapper: true, cell: true }" :scroll="{ x: '120%', y: '100%' }" @page-change="handlePageChange"
                @page-size-change="handlePageSizeChange">
                <template #columns>
                    <a-table-column title="ID" data-index="id"  :width="80"  ellipsis tooltip/>
                    <a-table-column title="任务名称" data-index="jobName"  :width="180"  ellipsis tooltip/>
                    <a-table-column title="任务ID" data-index="jobId"  :width="150"  ellipsis tooltip/>
                    <a-table-column title="执行状态" data-index="status"  :width="150"  ellipsis tooltip/>
                    <a-table-column title="详情" data-index="detail"  :width="260">
                        <template #cell="{ record }">
                            <div class="detail-cell">{{ record.detail }}</div>
                        </template>
                    </a-table-column>
                    <a-table-column title="错误信息" data-index="error"  :width="150"  ellipsis tooltip/>
                    <a-table-column title="开始时间" data-index="startTime"  :width="150"  ellipsis tooltip>
                        <template #cell="{ record }">
                            {{ record['startTime'] ? formatTime(record['startTime']) : "" }}
                        </template>
                    </a-table-column>
                    <a-table-column title="结束时间" data-index="endTime"  :width="150"  ellipsis tooltip>
                        <template #cell="{ record }">
                            {{ record['endTime'] ? formatTime(record['endTime']) : "" }}
                        </template>
                    </a-table-column>
                    <a-table-column title="执行时长(秒)" data-index="duration"  :width="150"  ellipsis tooltip>
                        <template #cell="{ record }">
                            {{ record['duration'] ? (record['duration'] / 1000000000).toFixed(4) : "" }}
                        </template>
                    </a-table-column>
                    <a-table-column title="重试次数" data-index="retryCount"  :width="150"  ellipsis tooltip/>
                    <a-table-column title="操作" :width="150" :fixed="isMobile ? '' : 'right'">
                        <template #cell="{ record }">
                            <a-popconfirm content="确定要删除这条数据吗？" @ok="handleDelete(record.id)">
                                <a-button size="small" status="danger" v-hasPerm="['system:sysjobresults:delete']">
                                    删除
                                </a-button>
                            </a-popconfirm>
                        </template>
                    </a-table-column>
                </template>
            </a-table>

        </a-card>
    </div>
</div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSysJobResultsPluginHook } from '@/hooks/useSysJobResults';
import { useRouteQueryWatch } from '@/hooks/useRouteQueryWatch';
import { useRouteConfigStore } from '@/store/modules/route-config';
import { getSysJobsList } from '@/api/sysjobs';
import { formatTime } from '@/globals';
import { useDevicesSize } from '@/hooks/useDevicesSize';

const route = useRoute();
const router = useRouter();
const routeStore = useRouteConfigStore();
const { isMobile } = useDevicesSize();
const {
    dataList,
    loading,
    total,
    currentPage,
    pageSize,
    fetchDataList,
    deleteData,
    resetSearchParams
} = useSysJobResultsPluginHook();

// 搜索表单
const searchForm = reactive({
    jobIds: [] as string[],
    status: '',
    startTimeRange: [],
});

// 任务下拉选项（任务ID为字符串，label 显示「任务名称 (id=任务ID)」）
const jobOptions = ref<{ label: string; value: string }[]>([]);

// 拉取任务列表作为下拉选项
const loadJobOptions = async () => {
    try {
        const res = await getSysJobsList({ pageNum: 1, pageSize: 200 });
        jobOptions.value = (res.data?.list || []).map((job) => ({
            label: `${job.name} (id=${job.id})`,
            value: job.id,
        }));
    } catch (error) {
        console.error('加载任务选项失败:', error);
    }
};


// 分页配置
const paginationConfig = computed(() => ({
    total: total.value,
    current: currentPage.value,
    pageSize: pageSize.value,
    showTotal: true,
    showJumper: true,
    showPageSize: true,
    pageSizeOptions: [10, 20, 30, 50],
}));

// 获取数据列表
const loadData = async (pageNum: number = currentPage.value, pageSizeVal: number = pageSize.value) => {
    const params: any = {
        pageNum,
        pageSize: pageSizeVal,
    };
    if (searchForm.jobIds.length > 0) {
        params.jobIds = searchForm.jobIds;
    }
    if (searchForm.status) {
        params.status = searchForm.status;
    }
    if (searchForm.startTimeRange && searchForm.startTimeRange.length === 2) {
        params.startTimeStart = searchForm.startTimeRange[0];
        params.startTimeEnd = searchForm.startTimeRange[1];
    }
    await fetchDataList(params);
};

// 处理分页变化
const handlePageChange = (page: number) => {
    loadData(page, pageSize.value);
};

// 处理页面大小变化
const handlePageSizeChange = (size: number) => {
    loadData(1, size); // 页码重置为1
};

// 搜索处理
const handleSearch = () => {
    loadData(1); // 搜索时重置到第一页
};

// 重置搜索
const handleReset = async () => {
    // URL 带跳转参数(任务管理「查看日志」跳入 jobId)时:replace 到裸路径清 query,守卫自动
    // 建/切裸路径页签并注册缓存;随后删旧带参页签+旧 keep-alive 缓存(复刻 Tabs 页签点 X 的
    // removeTabsList+removeRouteName 成对清理),不留双页签;旧实例随即销毁,展示交给裸路径
    // 实例(新建=空筛选全量,已存在=其自身状态),故无需再做本实例的清表单/重查
    if (route.query.jobId) {
        const oldFullPath = route.fullPath; // 先存,replace 后 route 即变
        await router.replace({ path: route.path });
        routeStore.removeTabsList(oldFullPath);
        routeStore.removeRouteName(oldFullPath);
        return;
    }
    searchForm.jobIds = [];
    searchForm.status = '';
    searchForm.startTimeRange = [];
    resetSearchParams();
    loadData(1);
};

// 删除数据
const handleDelete = async (id: number) => {
    try {
        await deleteData(id);
        // 重新加载当前页数据
        await loadData();
        // 显示删除成功消息
        // 这里可以使用项目的消息提示机制
    } catch (error) {
        // 显示删除失败消息
        console.error('删除失败:', error);
    }
};

// 监听路由参数变化，自动执行查询（任务管理「查看日志」带单个 jobId 跳转，兼容进多选数组；
// 统一 hook:keep-alive 后台实例误触发由 hook 内 fullPath 守卫拦截）
useRouteQueryWatch('jobId', (v) => {
    searchForm.jobIds = [v];
    loadData(1);
});

onMounted(async () => {
    // 任务下拉选项无论是否带路由参数都加载
    loadJobOptions();
    // 如果路由中没有 jobId 参数，则初始化加载数据
    if (!route.query.jobId) {
        await loadData();
    }
})

</script>

<style scoped lang="scss">
/* 详情列换行展示全部内容：pre-wrap 保留换行符，break-all 保证长无空格串（如任务标识-纳秒）也折行 */
.detail-cell {
    white-space: pre-wrap;
    word-break: break-all;
}
</style>
