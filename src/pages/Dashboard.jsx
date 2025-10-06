import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import AdminDashboard from "../components/dashboards/AdminDashboard";
import SupplierDashboard from "../components/dashboards/SupplierDashboard";
import FactoryDashboard from "../components/dashboards/FactoryDashboard";
import CompanyDashboard from "../components/dashboards/CompanyDashboard";
import TransporterDashboard from "../components/dashboards/TransporterDashboard";
import CustomerDashboard from "../components/dashboards/CustomerDashboard";
import ModeratorDashboard from "../components/dashboards/ModeratorDashboard";
import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await User.me();
        setUser(currentUser);
      } catch (error) {
        console.error("Failed to fetch user", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center p-20">
        <h2 className="text-2xl font-bold mb-4">Acesso Negado</h2>
        <p className="mb-6">Por favor, faça login para aceder ao seu painel.</p>
        <Button asChild>
          <Link to={createPageUrl("Home")}>Ir para Login</Link>
        </Button>
      </div>
    );
  }

  const userRoles = Array.isArray(user.roles) ? user.roles : [];
  const approvedRoles = Array.isArray(user.approved_roles) ? user.approved_roles : [];
  
  // Prioridade de Dashboards (do mais específico para o mais geral)
  console.log('User roles:', userRoles, 'Approved roles:', approvedRoles); // Debug
  
  // 1. Admin tem acesso total
  if (userRoles.includes("admin") && approvedRoles.includes("admin")) {
    return <AdminDashboard user={user} />;
  }
  
  // 2. Moderador
  if (userRoles.includes("moderator") && approvedRoles.includes("moderator")) {
    return <ModeratorDashboard user={user} />;
  }
  
  // 3. Fábrica
  if (userRoles.includes("factory") && approvedRoles.includes("factory")) {
    return <FactoryDashboard user={user} />;
  }
  
  // 4. Fornecedor (CORRIGIDO - agora verifica se tem role supplier, mesmo sem aprovação)
  if (userRoles.includes("supplier")) {
    return <SupplierDashboard user={user} isHybrid={approvedRoles.includes("transporter")} />;
  }
  
  // 5. Empresa (Cliente B2B)
  if (userRoles.includes("company")) {
    return <CompanyDashboard user={user} />;
  }
  
  // 6. Transportador
  if (approvedRoles.includes("transporter")) {
    return <TransporterDashboard user={user} />;
  }

  // 7. Cliente (B2C) como fallback
  return <CustomerDashboard user={user} />;
}