
import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, CheckCircle, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function SettingsPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    postal_code: "",
  });
  const [companyData, setCompanyData] = useState({
    company_name: "",
    nif: "",
  });
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const currentUser = await User.me();
        setUser(currentUser);
        setFormData({
          full_name: currentUser.full_name || "",
          email: currentUser.email || "",
          phone: currentUser.phone || "",
          address: currentUser.address || "",
          city: currentUser.city || "",
          postal_code: currentUser.postal_code || "",
        });
        setCompanyData({
          company_name: currentUser.company_name || "",
          nif: currentUser.nif || "",
        });
      } catch (error) {
        console.error("Failed to fetch user", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const handleInputChange = (e, setData) => {
    const { id, value } = e.target;
    setData(prev => ({ ...prev, [id]: value }));
  };

  const handlePersonalSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    try {
      await User.updateMyUserData(formData);
      setMessage("Dados pessoais atualizados com sucesso!");
    } catch (error) {
      setMessage("Erro ao atualizar dados. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    try {
      await User.updateMyUserData({ ...companyData, commercial_data_awaiting_approval: true });
      setMessage("Dados comerciais enviados para aprovação!");
      // Refresh user data to reflect change
      const updatedUser = await User.me();
      setUser(updatedUser);
    } catch (error) {
      setMessage("Erro ao enviar dados. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const renderTransporterTab = () => {
    const hasTransporterRole = Array.isArray(user?.roles) && user.roles.includes('transporter');
    const isApproved = Array.isArray(user?.approved_roles) && user.approved_roles.includes('transporter');

    if (isApproved) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Painel de Transportador</CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert className="border-green-200 bg-green-50 text-green-800">
                        <CheckCircle className="h-4 w-4" />
                        <AlertTitle>Acesso Aprovado</AlertTitle>
                        <AlertDescription>
                            A sua conta de transportador está ativa. Pode gerir os seus veículos e entregas na sua dashboard.
                        </AlertDescription>
                    </Alert>
                    <Link to={createPageUrl("Dashboard")} className="mt-4 inline-block">
                        <Button>Ir para a Dashboard de Transportador</Button>
                    </Link>
                </CardContent>
            </Card>
        );
    }

    if (hasTransporterRole && !isApproved) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Candidatura de Transportador</CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert className="mb-4 border-orange-200 bg-orange-50 text-orange-800">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Candidatura em Análise</AlertTitle>
                        <AlertDescription>
                            A sua candidatura para se tornar transportador foi submetida e está atualmente em revisão pela nossa equipa. Receberá uma notificação assim que o processo estiver concluído.
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Torne-se Transportador</CardTitle>
                <CardDescription>Ganhe dinheiro a fazer entregas. Candidate-se agora.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Ainda não é um transportador na nossa plataforma. Se tem um veículo e quer aumentar os seus rendimentos, clique no botão abaixo para iniciar a sua candidatura.</p>
                <Link to={createPageUrl("BecomeTransporter")} className="mt-4 inline-block">
                    <Button>Quero ser Transportador</Button>
                </Link>
            </CardContent>
        </Card>
    );
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!user) {
    return <div className="text-center p-8">Não foi possível carregar os seus dados.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-bold mb-6">Configurações da Conta</h1>
      <Tabs defaultValue="personal">
        <TabsList className="w-full flex flex-wrap justify-start gap-1 h-auto bg-gray-100 p-1">
          <TabsTrigger value="personal" className="flex-1 min-w-0 text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap">
            Dados Pessoais
          </TabsTrigger>
          <TabsTrigger value="company" className="flex-1 min-w-0 text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap">
            Dados Comerciais
          </TabsTrigger>
          <TabsTrigger value="transporter" className="flex-1 min-w-0 text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap">
            Transportador
          </TabsTrigger>
          <TabsTrigger value="security" className="flex-1 min-w-0 text-xs sm:text-sm px-2 sm:px-4 py-2 whitespace-nowrap">
            Segurança
          </TabsTrigger>
        </TabsList>
        <TabsContent value="personal" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Pessoais</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePersonalSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="full_name">Nome Completo</Label>
                    <Input id="full_name" value={formData.full_name} onChange={(e) => handleInputChange(e, setFormData)} />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={formData.email} onChange={(e) => handleInputChange(e, setFormData)} disabled />
                  </div>
                </div>
                <div>
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" value={formData.phone} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div>
                  <Label htmlFor="address">Morada</Label>
                  <Input id="address" value={formData.address} onChange={(e) => handleInputChange(e, setFormData)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">Cidade</Label>
                    <Input id="city" value={formData.city} onChange={(e) => handleInputChange(e, setFormData)} />
                  </div>
                  <div>
                    <Label htmlFor="postal_code">Código Postal</Label>
                    <Input id="postal_code" value={formData.postal_code} onChange={(e) => handleInputChange(e, setFormData)} />
                  </div>
                </div>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Guardar Alterações
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="company" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Comerciais</CardTitle>
              <CardDescription>Estes dados são usados para faturação e identificação da sua empresa.</CardDescription>
            </CardHeader>
            <CardContent>
              {user.commercial_data_awaiting_approval && (
                <Alert className="mb-4 border-orange-200 bg-orange-50 text-orange-800">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Dados em Aprovação</AlertTitle>
                  <AlertDescription>
                    As suas informações comerciais foram enviadas e estão a aguardar aprovação pela nossa equipa.
                  </AlertDescription>
                </Alert>
              )}
              <form onSubmit={handleCompanySubmit} className="space-y-4">
                <div>
                  <Label htmlFor="company_name">Nome da Empresa</Label>
                  <Input id="company_name" value={companyData.company_name} onChange={(e) => handleInputChange(e, setCompanyData)} />
                </div>
                <div>
                  <Label htmlFor="nif">NIF</Label>
                  <Input id="nif" value={companyData.nif} onChange={(e) => handleInputChange(e, setCompanyData)} />
                </div>
                <Button type="submit" disabled={isSubmitting || user.commercial_data_awaiting_approval}>
                  {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  {user.commercial_data_awaiting_approval ? "Em Aprovação" : "Guardar Dados Comerciais"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="transporter" className="mt-6">
          {renderTransporterTab()}
        </TabsContent>
        <TabsContent value="security" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Segurança</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="password">Alterar Palavra-passe</Label>
                  <Input id="password" type="password" placeholder="Nova palavra-passe" />
                  <Input id="confirm-password" type="password" placeholder="Confirmar nova palavra-passe" className="mt-2" />
                </div>
                <Button>Alterar Palavra-passe</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      {message && <div className="mt-4 text-center p-2 rounded-md bg-gray-100 text-gray-800">{message}</div>}
    </div>
  );
}
