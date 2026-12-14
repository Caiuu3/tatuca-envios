' Controle de Envios: mantém o servidor (porta 8080) no ar, sem janela.
' Confere a cada 15 s; se não responder, inicia o server.js escondido. Se ele cair, inicia de novo.
Option Explicit
Const PORTA = 8080
Dim sh, fso, dir, cmd, t0, fails
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
sh.CurrentDirectory = dir
cmd = """C:\Program Files\nodejs\node.exe"" """ & dir & "\server.js"""

' Só um vigia por vez.
If OutroVigia() Then WScript.Quit 0

Function OutroVigia()
  Dim wmi, procs, p, n
  Set wmi = GetObject("winmgmts:\\.\root\cimv2")
  Set procs = wmi.ExecQuery("SELECT CommandLine FROM Win32_Process WHERE Name='wscript.exe' OR Name='cscript.exe'")
  n = 0
  For Each p In procs
    If Not IsNull(p.CommandLine) Then
      If InStr(1, p.CommandLine, WScript.ScriptFullName, vbTextCompare) > 0 Then n = n + 1
    End If
  Next
  OutroVigia = (n > 1)
End Function

Function Responde()
  Dim http
  Responde = False
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 3000, 3000, 3000, 3000
  http.Open "GET", "http://127.0.0.1:" & PORTA & "/api/envios", False
  http.Send
  If Err.Number = 0 Then Responde = (http.Status = 200)
  Err.Clear
  On Error GoTo 0
End Function

fails = 0
Do
  If Responde() Then
    fails = 0
    WScript.Sleep 15000
  Else
    t0 = Timer
    sh.Run cmd, 0, True
    If Abs(Timer - t0) < 15 Then fails = fails + 1 Else fails = 0
    If fails >= 5 Then
      WScript.Sleep 300000
      fails = 0
    Else
      WScript.Sleep 3000
    End If
  End If
Loop
