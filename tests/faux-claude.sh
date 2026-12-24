#!/bin/bash
# Un faux Claude Code pour l'essai automatique : une demande, un accord, une réponse avec deux visuels.
read -r _
echo '{"type":"assistant","parent_tool_use_id":null,"message":{"content":[{"type":"tool_use","id":"a","name":"Read","input":{"file_path":"/Users/x/Desktop/notes.txt"}}]}}'
sleep 1
echo '{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"a","content":"ok"}]}}'
echo '{"type":"assistant","parent_tool_use_id":null,"message":{"content":[{"type":"tool_use","id":"b","name":"Bash","input":{"command":"mkdir -p ~/Desktop/Images && mv ~/Desktop/*.png ~/Desktop/Images/","description":"Ranger les images du Bureau dans un dossier"}}]}}'
echo '{"type":"control_request","request_id":"r1","request":{"subtype":"can_use_tool","tool_name":"Bash","input":{"command":"mkdir -p ~/Desktop/Images && mv ~/Desktop/*.png ~/Desktop/Images/","description":"Ranger les images du Bureau dans un dossier"},"permission_suggestions":[{"type":"addRules","rules":[{"toolName":"Bash","ruleContent":"mkdir"}],"behavior":"allow","destination":"localSettings"},{"type":"setMode","mode":"acceptEdits","destination":"session"}]}}'
read -r reponse
case "$reponse" in *'"behavior":"allow"'*) T="C’est rangé : 24 images déplacées dans un seul dossier." ;; *) T="Ok, je ne touche à rien." ;; esac
echo '{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"b","content":""}]}}'
echo '{"type":"stream_event","parent_tool_use_id":null,"event":{"type":"message_start"}}'
echo '{"type":"stream_event","parent_tool_use_id":null,"event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"'"$T"'"}}}'
sleep 1
echo '{"type":"result","subtype":"success","is_error":false,"session_id":"s","result":"'"$T"'\n@@{\"visuels\":[{\"type\":\"chiffres\",\"titre\":\"Ton Bureau (essai)\",\"items\":[{\"nom\":\"Avant\",\"valeur\":\"31 fichiers\"},{\"nom\":\"Après\",\"valeur\":\"7 fichiers\"}]},{\"type\":\"barres\",\"titre\":\"Ce que j’ai trouvé\",\"unite\":\"\",\"items\":[{\"nom\":\"Images\",\"valeur\":24},{\"nom\":\"PDF\",\"valeur\":5},{\"nom\":\"Autres\",\"valeur\":2}]}],\"detail\":\"Données d’essai.\"}"}'
cat >/dev/null
