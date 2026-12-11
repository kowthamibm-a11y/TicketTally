package com.example.demo.security;

import java.util.List;
import java.util.Optional;

import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.example.demo.entity.SystemUser;
import com.example.demo.repository.SystemUserRepository;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final SystemUserRepository systemUserRepository;

    public CustomUserDetailsService(SystemUserRepository systemUserRepository) {
        this.systemUserRepository = systemUserRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {

        Optional<SystemUser> user = systemUserRepository.findByEmail(username);

        if (user.isEmpty()) {
            user = systemUserRepository.findByUsername(username);
        }

        SystemUser systemUser = user.orElseThrow(
                () -> new UsernameNotFoundException("User not found: " + username));

        String role = systemUser.getRole() == null
                ? "TICKET_HOLDER"
                : systemUser.getRole().name();

        return new User(
                systemUser.getEmail() != null ? systemUser.getEmail() : systemUser.getUsername(),
                systemUser.getPassword(),
                List.of(new SimpleGrantedAuthority("ROLE_" + role)));
    }
}
