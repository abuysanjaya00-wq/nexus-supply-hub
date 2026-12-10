import PageHeader from "../page-header";
import MainImageStudio from "./main-image-studio";

export default function MainImagePage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="电商主图生成"
        lede="为女装跨境 listing 快速产出棚拍、街拍与细节主图方案，统一视觉语言。"
      />
      <MainImageStudio />
    </div>
  );
}
