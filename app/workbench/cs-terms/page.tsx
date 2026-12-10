import PageHeader from "../page-header";
import CsGlossary from "./cs-glossary";

export default function CsTermsPage() {
  return (
    <div className="wb-panel">
      <PageHeader
        title="客服术语"
        lede="女装跨境高频英文话术库：尺码、色差、退货与护理说明，一键复制回复。"
      />
      <CsGlossary />
    </div>
  );
}
