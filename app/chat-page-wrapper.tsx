"use client";

import { Suspense } from "react";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { AuthToastHandler } from "@/components/auth-toast-handler";
import { useCustomChat } from "@/hooks/useCustomChat";
import { useBrand } from "@/lib/contexts/brand-context";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useModelConfig } from "@/lib/stores/model-config-store";
import { StorageDebug } from "@/components/storage-debug";

/**
 * 🏠 主聊天界面组件（内部实现）
 */
function ChatPageContent() {
  // 🔐 用户认证状态
  const { isAuthenticated } = useAuthStore();

  // 🏪 品牌管理
  const { currentBrand } = useBrand();

  // 🤖 模型配置
  const { chatModel, classifyModel, replyModel } = useModelConfig();

  // 使用自定义聊天 Hook
  const chat = useCustomChat();

  // 聊天面板的通用 props
  const chatPanelProps = {
    ...chat,
    currentBrand,
    isAuthenticated,
    chatModel,
    classifyModel,
    replyModel,
  };

  return (
    <>
      {/* 认证 Toast 处理 */}
      <Suspense fallback={null}>
        <AuthToastHandler />
      </Suspense>

      <div className="flex h-dvh relative">
        <div className="w-full flex flex-col h-full">
          <ChatPanel {...chatPanelProps} />
        </div>

        {/* Debug component - remove in production */}
        {process.env.NODE_ENV === "development" && <StorageDebug />}
      </div>
    </>
  );
}

/**
 * 🏠 主聊天界面组件（导出）
 *
 * 集成了 AI 助手对话、飞书通知等功能
 * 支持智能载荷管理、任务状态监控和自动通知推送
 */
export default function ChatPageWrapper() {
  return <ChatPageContent />;
}
