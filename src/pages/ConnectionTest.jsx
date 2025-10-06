import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle, AlertCircle, Loader2, Zap } from 'lucide-react';
import { testTransportConnection } from "@/api/functions";

export default function ConnectionTestPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [testResult, setTestResult] = useState(null);

    const handleTest = async () => {
        setIsLoading(true);
        setTestResult(null);
        try {
            const { data } = await testTransportConnection();
            setTestResult(data);
        } catch (error) {
            console.error(error);
            const errorResponse = error.response?.data || { success: false, error: "Erro desconhecido ao chamar a função de teste." };
            setTestResult(errorResponse);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Zap className="w-6 h-6 text-blue-600" />
                        Teste de Conexão com a App de Transportes
                    </CardTitle>
                    <CardDescription>
                        Clique no botão abaixo para verificar se a app ConstruPreço consegue comunicar-se corretamente com a API de transportes que criámos.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-center">
                        <Button onClick={handleTest} disabled={isLoading} size="lg">
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                    A Testar...
                                </>
                            ) : (
                                "Executar Teste de Conexão"
                            )}
                        </Button>
                    </div>

                    {testResult && (
                        <Alert variant={testResult.success ? 'default' : 'destructive'}>
                            {testResult.success ? (
                                <CheckCircle className="h-4 w-4" />
                            ) : (
                                <AlertCircle className="h-4 w-4" />
                            )}
                            <AlertTitle>
                                {testResult.success ? "Teste Concluído com Sucesso!" : "O Teste Falhou"}
                            </AlertTitle>
                            <AlertDescription>
                                {testResult.success ? (
                                    <>
                                        <p>{testResult.message}</p>
                                        <p className="mt-2 text-xs">A API retornou {testResult.data?.total_jobs ?? 0} entregas disponíveis.</p>
                                    </>
                                ) : (
                                    <>
                                       <p><strong>Erro:</strong> {testResult.error}</p>
                                       {testResult.response && (
                                           <pre className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 rounded-md text-xs overflow-x-auto">
                                               {JSON.stringify(testResult.response, null, 2)}
                                           </pre>
                                       )}
                                    </>
                                )}
                            </AlertDescription>
                        </Alert>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}