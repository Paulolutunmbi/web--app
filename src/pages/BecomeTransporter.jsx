
import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Truck, DollarSign, Clock, Star, CheckCircle, Download, ArrowRight, UserCheck, ExternalLink, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from '@/api/entities';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function BecomeTransporterPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const fetchUser = async () => {
          try {
              const user = await User.me();
              setCurrentUser(user);
          } catch (e) {
              setCurrentUser(null);
          } finally {
              setLoading(false);
          }
      };
      fetchUser();
  }, []);
  
  const benefits = [
    { icon: DollarSign, title: "Ganhos Competitivos", desc: "Pagamentos por entrega completada, com pagamento imediato." },
    { icon: Clock, title: "Horários Flexíveis", desc: "Trabalhe quando e onde quiser, defina a sua disponibilidade." },
    { icon: Truck, title: "Entregas Optimizadas", desc: "Receba rotas inteligentes e consolidadas para maximizar ganhos." },
    { icon: Star, title: "Sistema de Mérito", desc: "Construa a sua reputação e ganhe prioridade em novas entregas." }
  ];

  const requirements = [
    "Seguro de responsabilidade civil",
    "Carta de condução válida (categoria apropriada)",
    "Veículo próprio com seguro válido (carrinha, camião, etc.)",
    "NIF português para faturação",
    "Smartphone para aceder à plataforma"
  ];

  const steps = [
    { number: 1, title: "Crie a sua conta", description: "Registe-se gratuitamente na plataforma." },
    { number: 2, title: "Submeta a candidatura", description: "Vá às configurações da sua conta e preencha os dados e documentos na secção 'Transportador'." },
    { number: 3, title: "Aguarde a aprovação", description: "A nossa equipa (ou o nosso agente IA) irá validar a sua candidatura rapidamente." },
    { number: 4, title: "Comece a entregar", description: "Assim que for aprovado, comece a receber e aceitar pedidos de entrega." }
  ];

  if (loading) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  const isApproved = currentUser && currentUser.approved_roles?.includes('transporter');

  // View for users who are already approved transporters
  if (isApproved) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full text-center">
          <CardContent className="p-12">
            <div className="w-32 h-32 mx-auto mb-6 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
              <CheckCircle className="w-16 h-16 text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-4 text-gray-900">🎉 Parabéns!</h1>
            <p className="text-gray-600 mb-8 text-lg">
              A sua conta de transportador foi aprovada! Pode agora aceder à aplicação exclusiva para transportadores.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <a 
                href="https://transportadores-app.construpreco.pt" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button size="lg" className="bg-green-600 hover:bg-green-700 w-full">
                  <ExternalLink className="w-5 h-5 mr-2" />
                  🚀 Aceder à App de Transportadores
                </Button>
              </a>
              
              <Link to={createPageUrl("Dashboard")} className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full">
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Voltar ao Painel
                </Button>
              </Link>
            </div>
            
            <div className="mt-8 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                💡 <strong>Dica:</strong> Adicione a app de transportadores ao ecrã inicial do seu telemóvel para acesso rápido!
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default view for new or non-transporter users
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-block bg-blue-100 p-4 rounded-full mb-4">
            <Truck className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
            Seja o seu Próprio Chefe. Torne-se Transportador Construpreço.
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Junte-se à nossa rede de parceiros de logística e transforme o seu veículo num ativo rentável, entregando materiais de construção em todo o país.
          </p>
        </div>

        {/* Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {benefits.map((benefit, index) => (
            <Card key={index} className="text-center hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <benefit.icon className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold mb-2 text-lg">{benefit.title}</h3>
                <p className="text-sm text-gray-600">{benefit.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-16">
          {/* How it works */}
          <div>
            <h2 className="text-3xl font-bold mb-6">Como Funciona</h2>
            <div className="relative border-l-2 border-blue-200 ml-6">
              {steps.map((step, index) => (
                <div key={index} className="mb-8 pl-12">
                  <div className="absolute -left-6 bg-blue-500 text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl">
                    {step.number}
                  </div>
                  <h3 className="font-semibold text-xl mb-1">{step.title}</h3>
                  <p className="text-gray-600">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
          {/* Requirements */}
          <Card>
            <CardHeader><CardTitle>Requisitos para se Juntar</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-1" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {!currentUser && (
            <Alert className="mb-12 bg-blue-50 border-blue-200 text-blue-800">
                <Truck className="h-4 w-4 text-blue-700" />
                <AlertTitle className="font-semibold text-blue-900">IMPORTANTE - Como Definir Preços de Produtos:</AlertTitle>
                <AlertDescription>
                    <ul className="list-disc pl-5 mt-2 space-y-1">
                        <li><strong>NÃO</strong> inclua custos de transporte no preço do produto.</li>
                        <li>O preço do produto deve ser <strong>apenas o custo do material</strong>.</li>
                        <li>O transporte é calculado à parte e automaticamente pela plataforma.</li>
                    </ul>
                </AlertDescription>
            </Alert>
        )}

        <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white rounded-xl p-12 text-center">
            <h2 className="text-4xl font-bold text-white mb-4">Pronto para Começar?</h2>
            <p className="text-gray-300 mb-8 max-w-2xl mx-auto">Registe-se hoje, complete a sua candidatura e comece a ganhar dinheiro com as suas entregas. A estrada é sua!</p>
            
            {currentUser ? (
                <div className="space-y-4">
                    <p className="text-white text-lg mb-6">Descarregue a app oficial para transportadores:</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <a href="https://play.google.com/store/apps/details?id=pt.construpreco.transportes" target="_blank" rel="noopener noreferrer">
                            <Button size="lg" className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-4">
                                <svg className="w-6 h-6 mr-3" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.61 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z"/>
                                </svg>
                                Google Play Store
                            </Button>
                        </a>
                        <a href="https://apps.apple.com/app/construpreco-transportes/id123456789" target="_blank" rel="noopener noreferrer">
                            <Button size="lg" className="bg-gray-900 hover:bg-gray-800 text-white px-8 py-4">
                                <svg className="w-6 h-6 mr-3" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M18.71,19.5C17.88,20.74 17,21.95 15.66,21.97C14.32,22 13.89,21.18 12.37,21.18C10.84,21.18 10.37,21.95 9.1,22C7.79,22.05 6.8,20.68 5.96,19.47C4.25,17 2.94,12.45 4.7,9.39C5.57,7.87 7.13,6.91 8.82,6.88C10.1,6.86 11.32,7.75 12.11,7.75C12.89,7.75 14.37,6.68 15.92,6.84C16.57,6.87 18.39,7.1 19.56,8.82C19.47,8.88 17.39,10.1 17.41,12.63C17.44,15.65 20.06,16.66 20.09,16.67C20.06,16.74 19.67,18.11 18.71,19.5M13,3.5C13.73,2.67 14.94,2.04 15.94,2C16.07,3.17 15.6,4.35 14.9,5.19C14.21,6.04 13.07,6.7 11.95,6.61C11.8,5.46 12.36,4.26 13,3.5Z"/>
                                </svg>
                                App Store
                            </Button>
                        </a>
                    </div>
                    <p className="text-gray-400 text-sm mt-4">
                        Disponível para Android e iOS • Gratuita • Sem publicidade
                    </p>
                </div>
            ) : (
                <Link to={createPageUrl("Register")}>
                    <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white text-lg">
                        Registar e Iniciar Candidatura
                    </Button>
                </Link>
            )}
        </div>
      </div>
    </div>
  );
}
