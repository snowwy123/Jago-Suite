from pathlib import Path
import argparse,json,subprocess,shutil
a=argparse.ArgumentParser();a.add_argument('--payload',required=True);a.add_argument('--output',required=True);a.add_argument('--version',default='0.3.8');a.add_argument('--test',action='store_true');a.add_argument('--release-branding',action='store_true');args=a.parse_args()
repo=Path(__file__).resolve().parents[1]; payload=Path(args.payload).resolve();out=Path(args.output).resolve();out.mkdir(parents=True,exist_ok=True)
specs=[('workscape','Workscape','','every studio in one window, in tabs or side by side'),('wobble','Wobble','Wobble','drawings that move'),('dither','Dither','Dither','print textures, inks and halftones for pictures and clips'),('repeat','Repeat','Repeat','seamless patterns'),('worldbuilding','World','Worldbuilding','maps, characters and stories'),('material','Material','Material','surfaces and textures'),('music','Sound','Music-SFX','music and sound effects'),('library','Library','Library-Production','fonts, pictures, boards, layouts and documents'),('companion','Companion','Companion','notes, reminders and screen captures'),('pulse','Pulse','Pulse','films that move to music')]
if (payload/'3D-Workshop').exists():
 for required in ['Jago-3D-Workshop.exe','Jago-3D-Workshop.html','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll']:
  if not (payload/'3D-Workshop'/required).is_file():raise ValueError('Incomplete 3D Workshop payload: '+required)
 specs.insert(next(i for i,spec in enumerate(specs) if spec[0]=='material')+1,('workshop','3D-Workshop','3D-Workshop','3D scenes, models and prints'))
# Double-clicking one of these opens it in its studio.
projects={'workscape':('.jagoworkspace','Workscape workspace'),'wobble':('.jago','Wobble drawing'),'dither':('.jagodither','Dither print'),'repeat':('.jagorepeat','Repeat pattern'),'worldbuilding':('.jagoworld','World project'),'material':('.jagomaterial','Material surface'),'workshop':('.jago3d','3D Workshop scene'),'music':('.jagomusic','Sound song'),'library':('.jagolibrary','Library project'),'pulse':('.jagopulse','Pulse film')}
def progid(key):return ('JagoTest.' if args.test else 'JagoSuite.')+key
def extension(key):return projects[key][0]+('-setuptest' if args.test else '')
def display(name):return '3D Workshop' if name=='3D-Workshop' else name
def quote(s):return s.replace('"','""')
def relapp(name,folder):return (folder+'\\' if folder else '')+'Jago-'+name+'.exe'
appid='JagoSuiteSavepointTest' if args.test else 'JagoSuiteInstallerPreview'; channel='SavepointTest' if args.test else 'Preview'
group='Jago Suite Isolated Test' if args.test else 'Jago Suite Preview'
iss=['[Setup]',f'AppId={appid}',f'AppName={group}',f'AppVersion={args.version}','AppPublisher=Cameron Jago Lis Illustrates','AppPublisherURL=https://jagosuite.co.uk/',f'DefaultDirName={{localappdata}}\\Programs\\{group}',f'DefaultGroupName={group}','PrivilegesRequired=lowest','ArchitecturesAllowed=x64compatible','ArchitecturesInstallIn64BitMode=x64compatible','DisableProgramGroupPage=yes','DisableWelcomePage=no','UsePreviousAppDir=yes','UsePreviousTasks=yes','UsePreviousSetupType=yes','WizardStyle=modern light','WizardSizePercent=120,140',f'WizardImageFile={repo}/Installer/Brand/wizard.bmp',f'WizardSmallImageFile={repo}/Installer/Brand/small.bmp','WizardImageStretch=yes','WizardImageBackColor=$E7F2F6','WizardBackColor=$E7F2F6',f'SetupIconFile={repo}/Installer/Brand/setup.ico','UninstallDisplayIcon={app}\\Branding\\setup.ico',f'OutputDir={out}',f'OutputBaseFilename=Jago-Suite-Setup-{"Isolated-Test" if args.test else "Preview"}','Compression=lzma2/normal','LZMAUseSeparateProcess=yes','LZMANumBlockThreads=8','SolidCompression=yes','ChangesAssociations=yes',f'VersionInfoVersion={args.version}','CloseApplications=yes','RestartApplications=no','[Messages]','WizardSelectComponents=What would you like?','SelectComponentsDesc=You can change this later by running setup again.','SelectComponentsLabel2=Tick the studios you want.','WizardSelectTasks=A few extras','SelectTasksDesc=All of these can be changed later.','SelectTasksLabel2=Tick anything you would like.','WizardSelectDir=Where should Jago go?','SelectDirDesc=The suggested place suits most people.','SelectDirLabel3=Setup will put Jago in this folder.','SelectDirBrowseLabel=Press Next to use it, or Browse to choose another.','WizardReady=Ready','ReadyLabel1=Setup has everything it needs.','ReadyLabel2a=Press Install to begin, or Back to change something.','ReadyLabel2b=Press Install to begin.','FinishedHeadingLabel=Jago is ready.','FinishedLabel=You will find the studios in the Start menu under Jago.','ClickFinish=Press Finish to close setup.','[Types]','Name: full; Description: "Everything"','Name: compact; Description: "Everything except the two large extras (about 900 MB smaller)"','Name: custom; Description: "Let me choose"; Flags: iscustom','[Components]']
for key,name,folder,benefit in specs:
 iss.append(f'Name: "{key}"; Description: "{display(name)}: {benefit}"; Types: full compact')
 if key=='library':
  for child,title,types in [('documents','Large extra: view Word, Excel and PowerPoint files','full'),('pdf','Edit and export PDFs','full compact'),('ocr','Read the text in scans','full compact')]:iss.append(f'Name: "library\\{child}"; Description: "{title}"; Types: {types}')
 if key=='pulse' and (payload/'Pulse/Transcription').exists():
  for required in ['whisper-cli.exe','whisper.dll','ggml.dll','ggml-base.dll','ggml-tiny.en.bin','whisper.cpp-LICENSE.txt','Whisper-model-LICENSE.txt']:
   if not (payload/'Pulse/Transcription'/required).is_file():raise ValueError('Incomplete transcription pack: '+required)
  iss.append('Name: "pulse\\transcription"; Description: "Large extra: write out the words of a song (English, on this computer)"; Types: full')
iss+=['[Tasks]','Name: desktop; Description: "Put shortcuts on the desktop"; Flags: unchecked','Name: projects; Description: "Open Jago projects by double-clicking them"']
if not args.test:
 pilotText=(repo/'Installer/pilot.iss').read_text(encoding='utf-8-sig')
 iss += [line for line in pilotText.split('[Tasks]\n')[1].split('[Files]')[0].splitlines() if 'Name: "pdf"' in line]
iss+=['Name: boardshortcut; Description: "Put Jago Board, for quick reference boards, in the Start menu"; Components: library; Flags: unchecked']
if (payload/'ExplorerThumbnails/Jago-Explorer-Thumbnails-Setup.exe').exists():iss.append('Name: explorerthumbnails; Description: "Set up Explorer project thumbnails (optional Windows component; administrator approval)"; Flags: unchecked')
iss+=['[Files]']
# Library only asks LibreOffice to draw pages, which needs its hyphenation but not spelling, synonyms or menu translations.
# Pages made with and without these are identical; leaving them out saves about 720 MB on disk.
office='Library-Production\\Tools\\Documents\\LibreOffice\\'
def unused(rel):
 name=rel.split('\\')[-1].lower()
 return rel.startswith(office+'program\\resource\\') or rel.startswith(office+'share\\extensions\\') and not name.startswith('hyph') and (name.startswith('th_') or name.endswith(('.dic','.aff')))
trimmed=set()
owned=[];started=set();late=('Library-Production\\Tools\\Documents\\','Pulse\\Transcription\\')
for f in sorted(payload.rglob('*'),key=lambda p:(next((i+1 for i,x in enumerate(late) if str(p.relative_to(payload)).startswith(x)),0),str(p))):
 if not f.is_file():continue
 rel=str(f.relative_to(payload))
 if unused(rel):trimmed.add(rel);continue
 top=rel.split('\\')[0];comp=next((k for k,n,folder,b in specs if folder and top==folder),None)
 if rel.startswith('Library-Production\\Tools\\Documents\\'):comp='library\\documents'
 if rel.startswith('Library-Production\\Tools\\PDF\\'):comp='library\\pdf'
 if rel.startswith('Library-Production\\Tools\\OCR\\'):comp='library\\ocr'
 if rel.startswith('Pulse\\Transcription\\'):comp='pulse\\transcription'
 if rel.startswith('ExplorerThumbnails\\'):comp=None
 if rel in ['Jago-Workscape.exe','Workscape-LICENSE.txt'] or rel.startswith('Documentation\\Workscape\\'):comp='workscape'
 dest=str(Path(rel).parent); dest='' if dest=='.' else '\\'+dest
 iss.append(f'Source: "{quote(str(f))}"; DestDir: "{{app}}{dest}"; Flags: ignoreversion'+('' if comp in started or comp not in ('library\\documents','pulse\\transcription') else ' solidbreak')+(f'; Components: "{comp}"' if comp else ''))
 started.add(comp)
 if comp:owned.append((comp,rel))
iss+=['[InstallDelete]']
if trimmed:
 iss.append(f'Type: filesandordirs; Name: "{{app}}\\{office}program\\resource"')
 iss+=[f'Type: files; Name: "{{app}}\\{rel}"' for rel in sorted(trimmed) if not rel.startswith(office+'program\\resource\\')]
for comp,rel in owned:
 if "'" in rel or '"' in rel:raise ValueError(rel)
 iss.append(f'Type: files; Name: "{{app}}\\{rel}"; Check: RemoveComponentFile(\'{comp}\', \'{rel}\')')
iss+=['[Icons]']
for key,name,folder,benefit in specs:
 exe=relapp(name,folder);iss.append(f'Name: "{{group}}\\Jago {display(name)}"; Filename: "{{app}}\\{exe}"; Components: {key}')
 iss.append(f'Name: "{{userdesktop}}\\Jago {display(name)} Preview"; Filename: "{{app}}\\{exe}"; Components: {key}; Tasks: desktop')
iss+=['Name: "{group}\\Jago Capture"; Filename: "{app}\\Companion\\Jago-Capture.exe"; Components: companion; AppUserModelID: "Jago.Capture"','Name: "{userdesktop}\\Jago Capture Preview"; Filename: "{app}\\Companion\\Jago-Capture.exe"; Components: companion; Tasks: desktop; AppUserModelID: "Jago.Capture"']
iss+=['Name: "{group}\\Jago Board"; Filename: "{app}\\Library-Production\\Jago-Board.exe"; Components: library; Tasks: boardshortcut; AppUserModelID: "Jago.Board"']
iss+=['Name: "{group}\\Uninstall Jago Suite Preview"; Filename: "{uninstallexe}"','[Registry]']
for key,name,folder,benefit in specs:
 registry='workspace' if key=='workscape' else key
 iss.append(f'Root: HKCU; Subkey: "Software\\Jago Suite\\{channel}\\Components\\{registry}"; ValueType: string; ValueName: Executable; ValueData: "{{app}}\\{relapp(name,folder)}"; Components: {key}; Flags: uninsdeletekey')
for key,name,folder,benefit in specs:
 if key not in projects:continue
 kind=progid(key);ext=extension(key);exe='{app}\\'+relapp(name,folder);tail=f'; Components: {key}; Tasks: projects'
 iss+=[f'Root: HKCU; Subkey: "Software\\Classes\\{kind}"; ValueType: string; ValueData: "{projects[key][1]}"{tail}; Flags: uninsdeletekey',f'Root: HKCU; Subkey: "Software\\Classes\\{kind}\\DefaultIcon"; ValueType: string; ValueData: "{exe},0"{tail}',f'Root: HKCU; Subkey: "Software\\Classes\\{kind}\\shell\\open\\command"; ValueType: string; ValueData: """{exe}"" ""%1"""{tail}',f'Root: HKCU; Subkey: "Software\\Classes\\{ext}\\OpenWithProgids"; ValueType: string; ValueName: "{kind}"{tail}; Flags: uninsdeletevalue uninsdeletekeyifempty',f'Root: HKCU; Subkey: "Software\\Classes\\{ext}"; ValueType: string; ValueData: "{kind}"{tail}; Flags: createvalueifdoesntexist uninsdeletekeyifempty']
iss+=['[Run]','Filename: "{app}\\Companion\\Jago-Capture.exe"; Parameters: "--register'+(' --test-shell' if args.test else '')+'"; Components: companion; Flags: runhidden','Filename: "{app}\\Library-Production\\Jago-Board.exe"; Parameters: "--register'+(' --test-shell' if args.test else '')+'"; Components: library; Flags: runhidden','Filename: "{app}\\Jago-Preview-Launcher.exe"; Parameters: "{code:LaunchArguments}"; Description: "Open Jago"; Check: HasWorkscape; Flags: postinstall nowait skipifsilent','Filename: "{app}\\Jago-Preview-Launcher.exe"; Parameters: "{code:LaunchArguments}"; Description: "Open the studios I chose"; Check: NoWorkscape; Flags: postinstall nowait skipifsilent unchecked','[Code]','function PathAttributes(Name: String): LongWord; external \'GetFileAttributesW@kernel32.dll stdcall\';']
if (payload/'ExplorerThumbnails/Jago-Explorer-Thumbnails-Setup.exe').exists():iss.insert(iss.index('[Code]'),'Filename: "{app}\\ExplorerThumbnails\\Jago-Explorer-Thumbnails-Setup.exe"; Tasks: explorerthumbnails; Description: "Set up Explorer thumbnails"; Flags: postinstall shellexec skipifsilent')
if not args.test:
 associations=[line for line in pilotText.split('[Registry]\n')[1].split('[Run]')[0].splitlines() if 'Software\\Classes' in line and 'Tasks: pdf' in line]
 at=iss.index('[Run]');iss[at:at]=associations
pilot=(repo/'Installer/pilot.iss').read_text(encoding='utf-8-sig');start=pilot.index('function RemoveComponentFile');end=pilot.index('function NextButtonClick',start);iss.append(pilot[start:end])
iss.append("function HasWebView(): Boolean;\nvar Version: String;\nbegin Result := (RegQueryStringValue(HKLM32, 'Software\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version<>'') and (Version<>'0.0.0.0')) or (RegQueryStringValue(HKCU, 'Software\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Version) and (Version<>'') and (Version<>'0.0.0.0')); end;")
iss.append("function NextButtonClick(PageID: Integer): Boolean;\nvar Code: Integer;\nbegin Result := True; if (PageID=wpWelcome) and not HasWebView() then begin Result := False; if MsgBox('Jago uses Microsoft Edge WebView2 to show its windows, and this computer does not have it yet. It is free and comes from Microsoft.'+#13#10#13#10+'Open the download page? Choose the Evergreen Bootstrapper, then press Next here again.', mbConfirmation, MB_YESNO)=IDYES then ShellExec('open','https://developer.microsoft.com/microsoft-edge/webview2/','','',SW_SHOWNORMAL,ewNoWait,Code); end; end;")
selected=' or '.join(f"WizardIsComponentSelected('{k}')" for k,n,f,b in specs)
iss.append('function PrepareToInstall(var NeedsRestart: Boolean): String;\nvar Existing, Version: String;\nbegin\n Result := \'\';')
iss.append(f" if not ({selected}) then begin Result := 'Choose at least one app. Use Windows Apps to uninstall everything.'; exit; end;")
iss.append(f" if RegQueryStringValue(HKCU, 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{appid}_is1', 'InstallLocation', Existing) and DirExists(Existing) and (CompareText(RemoveBackslashUnlessRoot(Existing),RemoveBackslashUnlessRoot(ExpandConstant('{{app}}'))) <> 0) then begin Result := 'Update this preview at '+Existing+', or uninstall it before choosing another location. Personal files are kept.'; exit; end;")
if not args.test:
 iss.append(" if WizardIsComponentSelected('companion') and RegQueryStringValue(HKCU, 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\JagoCompanionPreview_is1', 'InstallLocation', Existing) and DirExists(Existing) then begin Result := 'Companion has a separate preview installation at '+Existing+'. Untick Companion to keep using it, or uninstall that preview first to let this suite installer manage Companion. Notes and captures are kept.'; exit; end;")
iss.append(" if not HasWebView() then Result := 'Jago needs Microsoft Edge WebView2, which is free. Install it, then run this setup again.';\nend;")
iss.append(f"""procedure InitializeWizard();
var Before: String;
begin
 if RegQueryStringValue(HKCU, 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{appid}_is1', 'DisplayVersion', Before) then begin
  if Before='{args.version}' then WizardForm.WelcomeLabel1.Caption := 'Jago '+Before+' is installed.' else WizardForm.WelcomeLabel1.Caption := 'Update Jago to {args.version}';
  WizardForm.WelcomeLabel2.Caption := 'You have version '+Before+'. Your choices from last time are ticked already, so you can press Next all the way through.'+#13#10+#13#10+'Your projects, notes, captures and settings stay exactly where they are.'+#13#10+#13#10+'To add a studio, tick it. To remove one, untick it. Setup asks before it closes a studio you have open.';
 end else begin
  WizardForm.WelcomeLabel1.Caption := 'Make something today.';
  WizardForm.WelcomeLabel2.Caption := 'Ten studios for drawing, pattern, print, maps, sound, 3D and film, with a companion for your notes.'+#13#10+#13#10+'Take all of them or only the ones you want. Everything runs on this computer, with no account and nothing uploaded.'+#13#10+#13#10+'You can run this setup again at any time to add or remove a studio.';
 end;
end;""")
iss.append("function HasWorkscape(): Boolean;\nvar Path: String;\nbegin Result := WizardIsComponentSelected('workscape') or FileExists(ExpandConstant('{app}\\Jago-Workscape.exe'));")
if not args.test:
 for ch in ['Preview','Stable']:iss.append("if not Result then if RegQueryStringValue(HKCU, 'Software\\Jago Suite\\"+ch+"\\Components\\workspace', 'Executable', Path) then Result := FileExists(Path);")
iss.append("end;\nfunction NoWorkscape(): Boolean;\nbegin Result := not HasWorkscape(); end;")
iss.append("function LaunchArguments(Param: String): String;\nbegin Result := '"+('--isolated-no-registry' if args.test else '')+"';")
for key,name,folder,benefit in specs:iss.append(f"if WizardIsComponentSelected('{key}') then Result := Result+' {key}';")
iss.append("end;")
iss.append('procedure CurStepChanged(CurStep: TSetupStep);\nvar Existing: String;\nbegin\n if CurStep<>ssPostInstall then exit;')
if not args.test:
 for comp,task,ext,progid in [('library','pdf','.pdf','JagoPreview.PDF')]:
  iss.append(f"if not WizardIsComponentSelected('{comp}') or not WizardIsTaskSelected('{task}') then begin RegDeleteValue(HKCU,'Software\\Classes\\{ext}\\OpenWithProgids','{progid}'); RegDeleteKeyIncludingSubkeys(HKCU,'Software\\Classes\\{progid}'); end;")
if not args.test:
 # Earlier versions had a separate choice for these two.
 for ext,old in [('.jagolibrary','JagoPreview.Library'),('.jagoworkspace','JagoPreview.Workscape')]:iss.append(f"RegDeleteValue(HKCU,'Software\\Classes\\{ext}\\OpenWithProgids','{old}'); RegDeleteKeyIncludingSubkeys(HKCU,'Software\\Classes\\{old}');")
iss.insert(next(i for i,x in enumerate(iss) if x.startswith('procedure CurStepChanged')),"procedure ForgetType(Ext, Kind: String);\nvar Now: String;\nbegin RegDeleteValue(HKCU,'Software\\Classes\\'+Ext+'\\OpenWithProgids',Kind); RegDeleteKeyIncludingSubkeys(HKCU,'Software\\Classes\\'+Kind); if RegQueryStringValue(HKCU,'Software\\Classes\\'+Ext,'',Now) and (Now=Kind) then RegDeleteValue(HKCU,'Software\\Classes\\'+Ext,''); RegDeleteKeyIfEmpty(HKCU,'Software\\Classes\\'+Ext+'\\OpenWithProgids'); RegDeleteKeyIfEmpty(HKCU,'Software\\Classes\\'+Ext); end;")
for key in projects:
 if any(key==x[0] for x in specs):iss.append(f"if not WizardIsComponentSelected('{key}') or not WizardIsTaskSelected('projects') then ForgetType('{extension(key)}','{progid(key)}');")
for key,name,folder,benefit in specs:
 registry='workspace' if key=='workscape' else key; path=relapp(name,folder)
 iss.append(f"if not WizardIsComponentSelected('{key}') then begin\n if RegQueryStringValue(HKCU, 'Software\\Jago Suite\\{channel}\\Components\\{registry}', 'Executable', Existing) and (CompareText(Existing, ExpandConstant('{{app}}\\{path}'))=0) then RegDeleteKeyIncludingSubkeys(HKCU, 'Software\\Jago Suite\\{channel}\\Components\\{registry}');\n DeleteFile(ExpandConstant('{{group}}\\Jago {display(name)}.lnk')); end;")
 iss.append(f"if not WizardIsComponentSelected('{key}') or not WizardIsTaskSelected('desktop') then DeleteFile(ExpandConstant('{{userdesktop}}\\Jago {display(name)} Preview.lnk'));")
iss.append("if not WizardIsComponentSelected('companion') then DeleteFile(ExpandConstant('{group}\\Jago Capture.lnk'));")
iss.append("if not WizardIsComponentSelected('companion') or not WizardIsTaskSelected('desktop') then DeleteFile(ExpandConstant('{userdesktop}\\Jago Capture Preview.lnk'));")
iss.append("if not WizardIsComponentSelected('library') or not WizardIsTaskSelected('boardshortcut') then DeleteFile(ExpandConstant('{group}\\Jago Board.lnk'));")
iss+=['end;','procedure RegisterExtraCloseApplicationsResources();','begin']
for key,name,folder,benefit in specs:iss.append(f"RegisterExtraCloseApplicationsResource(ExpandConstant('{{app}}\\{relapp(name,folder)}'));")
for extra in ['Companion/Jago-Capture.exe','Companion/Jago-Recorder.exe','Companion/Jago-Preview.exe','Companion/Jago-Update.exe','Library-Production/Jago-Board.exe']:iss.append("RegisterExtraCloseApplicationsResource(ExpandConstant('{app}\\"+extra.replace('/','\\')+"'));")
iss.append('end;')
iss.append("function Leaving(Component, Name, Relative, Space, NewLine: String): String;\nbegin if not WizardIsComponentSelected(Component) and FileExists(ExpandConstant('{app}\\'+Relative)) then Result := Space+Name+NewLine else Result := ''; end;")
iss.append("function UpdateReadyMemo(Space, NewLine, U, D, T, C, G, Tasks: String): String;\nvar Gone: String;\nbegin Gone := '';")
for key,name,folder,benefit in specs:iss.append(f"Gone := Gone+Leaving('{key}','{display(name)}','{relapp(name,folder)}',Space,NewLine);")
iss.append("Result := ''; if Gone<>'' then Result := 'Will be removed (your projects are kept):'+NewLine+Gone+NewLine; if D<>'' then Result := Result+D+NewLine+NewLine; Result := Result+C; if Tasks<>'' then Result := Result+NewLine+NewLine+Tasks; end;")
if args.test:iss=[line.replace('AppUserModelID: "Jago.Capture"','AppUserModelID: "Jago.Test.Installer.Capture"').replace('AppUserModelID: "Jago.Board"','AppUserModelID: "Jago.Test.Installer.Board"') for line in iss]
if args.release_branding:
 iss=[line.replace('Jago Suite Preview','Jago Suite').replace('Jago-Preview-Launcher.exe','Jago-Suite-Launcher.exe').replace(' Preview\"','\"').replace(' Preview.lnk','.lnk').replace('Update this preview at ','Update this installation at ') for line in iss]
 if not args.test:iss=[line.replace('OutputBaseFilename=Jago-Suite-Setup-Preview','OutputBaseFilename=Jago-Suite-Setup-v'+args.version) for line in iss]
if not (payload/'Jago-Preview-Launcher.exe').exists() and (payload/'Jago-Suite-Launcher.exe').exists():iss=[line.replace('Jago-Preview-Launcher.exe','Jago-Suite-Launcher.exe') for line in iss]
script=out/'full-suite.iss';script.write_text('\n'.join(iss),encoding='utf-8-sig')
subprocess.run([r'C:\Jago Studio Dev\work\Installer-Pilot\Compiler\ISCC.exe',str(script)],check=True,stdout=(out/'compiler.log').open('w',encoding='utf-8'),stderr=subprocess.STDOUT)
print('Built '+str(out))

