import React, { useState } from "react";
import { User } from "@/api/entities";
import { InvokeLLM } from "@/api/integrations";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Building, Truck, HardHat, User as UserIcon, Loader2, Gift } from "lucide-react";
import { createPageUrl } from "@/utils";

export default function RegisterPage() {
  const [selectedType, setSelectedType] = useState(null);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [companyData, setCompanyData] = useState({ company_name: "", nif: "" });
  const [isValidating, setIsValidating] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [affiliateCode, setAffiliateCode] = useState("");

  const accountTypes = [
    { type: "company", title: "Empresa de Construção", icon: HardHat, description: "Compre materiais com preços especiais para empresas.", requiresNIF: true },
    { type: "supplier", title: "Fornecedor / Fábrica", icon: Building, description: "Venda os seus produtos na nossa plataforma.", requiresNIF: true },
    { type: "transporter", title: "Transportador", icon: Truck, description: "Ganhe dinheiro a fazer entregas.", requiresNIF: true },
    { type: "customer", title: "Cliente Individual", icon: UserIcon, description: "Para compras pessoais e pequenas obras.", requiresNIF: false },
  ];

  const handleLogin = async () => {
    try {
      // Método correto de login usando o SDK base44
      await User.login();
    } catch (error) {
      console.error("Erro ao fazer login:", error);
      setValidationMessage("Erro ao iniciar sessão. Tente novamente.");
    }
  };

  const validateCompanyData = async () => {
    if (!companyData.company_name || !companyData.nif) {
      setValidationMessage("Por favor, preencha todos os campos.");
      return false;
    }

    setIsValidating(true);
    setValidationMessage("A validar dados da empresa...");
    
    try {
      // Validar dados da empresa com IA
      const validation = await InvokeLLM({
        prompt: `Valide os seguintes dados de empresa portuguesa:
        Nome: ${companyData.company_name}
        NIF: ${companyData.nif}
        
        Verifique se:
        1. O NIF tem formato válido (9 dígitos)
        2. Se o nome da empresa parece real e profissional
        3. Se parece ser uma empresa legítima
        
        Responda apenas com "VÁLIDO" ou "INVÁLIDO" seguido de uma breve explicação.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            status: { type: "string", enum: ["VÁLIDO", "INVÁLIDO"] },
            explanation: { type: "string" }
          }
        }
      });

      if (validation.status === "INVÁLIDO") {
        setValidationMessage(`Dados inválidos: ${validation.explanation}`);
        return false;
      }

      setValidationMessage("Dados validados com sucesso!");
      return true;
    } catch (error) {
      console.error("Erro na validação:", error);
      setValidationMessage("Erro na validação. Tente novamente.");
      return false;
    } finally {
      setIsValidating(false);
    }
  };

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    const accountType = accountTypes.find(acc => acc.type === type);
    if (accountType && accountType.requiresNIF) {
      setShowCompanyForm(true);
    } else {
      setShowCompanyForm(false);
    }
  };

  const handleRegister = async () => {
    if (!selectedType) {
      setValidationMessage("Por favor, selecione um tipo de conta.");
      return;
    }

    // Se requer NIF, validar primeiro
    if (showCompanyForm) {
      const isValid = await validateCompanyData();
      if (!isValid) return;
    }

    // Guardar dados no localStorage
    localStorage.setItem("user_type_selection", selectedType);
    if (affiliateCode) {
      localStorage.setItem("affiliate_code", affiliateCode);
    }
    if (showCompanyForm) {
      localStorage.setItem("company_data", JSON.stringify(companyData));
    }

    // Redirecionar para o login - após login, o PostRegister irá processar os dados guardados
    try {
      await User.login();
    } catch (error) {
      console.error("Erro ao registar:", error);
      setValidationMessage("Erro ao iniciar o registo. Tente novamente.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Bem-vindo ao Construpreço!</h1>
          <p className="text-xl text-gray-600 mb-8">Para começar, escolha o tipo de conta que melhor se adequa a si.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {accountTypes.map((acc) => (
            <Card
              key={acc.type}
              className={`text-left cursor-pointer transition-all duration-200 ${selectedType === acc.type ? 'border-blue-500 border-2 shadow-lg' : 'hover:shadow-md'}`}
              onClick={() => handleTypeSelect(acc.type)}
            >
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${selectedType === acc.type ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    <acc.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{acc.title}</h3>
                    <p className="text-sm text-gray-500">{acc.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {showCompanyForm && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <h3 className="font-semibold text-lg mb-4">Dados da Empresa</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="company_name">Nome da Empresa</Label>
                  <Input
                    id="company_name"
                    value={companyData.company_name}
                    onChange={(e) => setCompanyData({...companyData, company_name: e.target.value})}
                    placeholder="Ex: Construções Silva, Lda."
                  />
                </div>
                <div>
                  <Label htmlFor="nif">NIF</Label>
                  <Input
                    id="nif"
                    value={companyData.nif}
                    onChange={(e) => setCompanyData({...companyData, nif: e.target.value})}
                    placeholder="123456789"
                    maxLength="9"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedType && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-green-600" />
                <h3 className="font-semibold text-lg">Tem um código de afiliado?</h3>
              </div>
              <p className="text-sm text-gray-500 mb-4">Insira o código para ganhar 5% de desconto na sua primeira compra!</p>
              <Input
                value={affiliateCode}
                onChange={(e) => setAffiliateCode(e.target.value)}
                placeholder="Ex: BEMVINDO10"
              />
            </CardContent>
          </Card>
        )}

        {validationMessage && (
          <Alert className={`mb-6 ${validationMessage.includes('sucesso') ? 'border-green-200 bg-green-50' : validationMessage.includes('Erro') || validationMessage.includes('inválidos') ? 'border-red-200 bg-red-50' : 'border-blue-200 bg-blue-50'}`}>
            <AlertDescription className={validationMessage.includes('sucesso') ? 'text-green-800' : validationMessage.includes('Erro') || validationMessage.includes('inválidos') ? 'text-red-800' : 'text-blue-800'}>
              {isValidating && <Loader2 className="w-4 h-4 animate-spin inline mr-2" />}
              {validationMessage}
            </AlertDescription>
          </Alert>
        )}

        <div className="text-center">
          <Button 
            size="lg" 
            onClick={handleRegister} 
            disabled={!selectedType || isValidating}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isValidating ? "A validar..." : "Registar com Google"}
          </Button>
        </div>
        
        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">
            Já tem uma conta?{' '}
            <Button variant="link" onClick={handleLogin} className="p-0 h-auto text-blue-600">
              Faça login aqui.
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}