import { useNavigate } from "react-router-dom";
import { CrisisGateway } from "../components/crisis/CrisisGateway";
import { useShieldStore } from "../store/shield";
import type { CrisisScenario } from "../types/shield";

/** Crisis gateway page (§6.9): thin shell over the `CrisisGateway` component. */
export default function CrisisGatewayPage() {
  const navigate = useNavigate();
  const setScenario = useShieldStore((s) => s.setScenario);

  const handleSelectScenario = (scenario: CrisisScenario) => {
    setScenario(scenario);
    navigate(`/crisis/${scenario}`);
  };

  return <CrisisGateway onSelectScenario={handleSelectScenario} />;
}
