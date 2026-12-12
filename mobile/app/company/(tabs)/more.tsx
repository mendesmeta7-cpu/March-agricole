import { MoreMenu } from "@/navigation/MoreMenu";
import { companyMoreSections } from "@/navigation/sections";

export default function CompanyMoreScreen() {
  return <MoreMenu sections={companyMoreSections} spaceName="Société" />;
}
