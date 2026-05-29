import { motion } from "motion/react";
import Image from "next/image";

export const ProjectInfo = () => {
  return (
    <motion.div className="w-full px-4">
      <div className="rounded-lg bg-white/40 backdrop-blur-md p-6 flex flex-col gap-4 text-center text-base dark:text-zinc-400 shadow-sm">
        <div className="flex flex-row justify-center items-center">
          <div className="relative h-12 w-60">
            <Image
              src="/light_1x-removebg.png"
              alt="花卷智能助手 Huajune"
              fill
              className="object-contain dark:hidden"
              priority
            />
            <Image
              src="/dark_1x-removebg.png"
              alt="花卷智能助手 Huajune"
              fill
              className="object-contain hidden dark:block"
              priority
            />
          </div>
        </div>
        <p>
          花卷智能体（Huajune Agent）能够通过本地浏览器自动化工具，协助您回复 BOSS 直聘和鱼泡上的招聘消息。
          <br />
          回复内容会结合品牌、岗位和对话上下文生成，发送前请确认关键信息准确。
        </p>
      </div>
    </motion.div>
  );
};
